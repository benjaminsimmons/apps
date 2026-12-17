import type { DateString, PlannerData } from './types.ts'
import { PlannerError, addList, deleteList, orderLists, renameList } from './lists.ts'
import { addTask, deleteTask, editTask, type TaskChanges } from './tasks.ts'
import { addStep } from './steps.ts'
import { liveLists } from './views.ts'
import { isValidDate } from '../shared/dates.ts'
import { live } from '../shared/records.ts'

export type BulkAction =
  | { kind: 'addTask'; list: string; title: string; due?: DateString }
  | { kind: 'editTask'; task: string; title?: string; due?: DateString | null; important?: boolean }
  | { kind: 'moveTask'; task: string; list: string }
  | { kind: 'deleteTask'; task: string }
  | { kind: 'addList'; name: string }
  | { kind: 'renameList'; list: string; name: string }
  | { kind: 'deleteList'; list: string }
  | { kind: 'mergeLists'; from: string; into: string }
  | { kind: 'mergeTasks'; tasks: string[]; into: string }
  | { kind: 'orderLists'; lists: string[] }

/** What one bulk change did, so it can be undone: the data just before it and just after it. */
export interface BulkUndo { before: PlannerData; after: PlannerData }

export const MAX_BULK = 50
export const BULK_UNREADABLE = "Gemini's answer could not be read. Try asking again, in other words."

// parseBulk: the checks every kind uses. These lines go INSIDE parseBulk, as its first lines after reading the JSON, because they use its `data` argument
function makeValidators(data: PlannerData) {
  const listIds = new Set(liveLists(data).map((l) => l.id))
  const isList = (id: unknown): id is string => typeof id === 'string' && listIds.has(id)
  const isTask = (id: unknown): id is string =>
    typeof id === 'string' && live(data.tasks).some((t) => t.id === id && listIds.has(t.listId))
  const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)
  return { isList, isTask, text }
}
// addTask: never write a `due: undefined` key
//   const a: BulkAction = { kind: 'addTask', list, title }; if (typeof e.due === 'string' && isValidDate(e.due)) a.due = e.due
// orderLists: every live list exactly once
//   Array.isArray(e.lists) && e.lists.length === listIds.size && new Set(e.lists).size === listIds.size && e.lists.every(isList)

// describeBulk, editTask
//   return `Change "${title}": ` + parts.join(', ')

// applyBulk, mergeTasks: every call returns new data, so always reassign d
//   for (const id of a.tasks) {
//     const t = d.tasks.find((x) => x.id === id)!
//     d = addStep(d, a.into, t.title, newId(), now)
//     for (const st of t.steps) d = addStep(d, a.into, st.title, newId(), now)
//   }

// describeBulk, mergeLists (n = live tasks in `from`, done ones included)
//   n === 0 ? `Merge the empty list "${from}" into "${into}"`
//           : `Merge the list "${from}" into "${into}", moving its ${n} task${n === 1 ? '' : 's'}`

// undoBulk: run this helper on the lists and on the tasks, with stamp = now.toISOString()
function putBack<T extends { id: string; updatedAt: string; deleted?: boolean }>(before: T[], after: T[], current: T[], stamp: string): T[] {
  const was = new Map(before.map((r) => [r.id, r]))
  const out = [...current]
  for (const a of after) {
    const b = was.get(a.id)
    if (b && JSON.stringify(b) === JSON.stringify(a)) continue
    const back: T = b ? { ...b, updatedAt: stamp } : { ...(current.find((r) => r.id === a.id) ?? a), deleted: true, updatedAt: stamp }
    const i = out.findIndex((r) => r.id === a.id)
    if (i >= 0) out[i] = back
    else out.push(back)
  }
  return out
}
//   return { ...current, lists: putBack(undo.before.lists, undo.after.lists, current.lists, stamp), tasks: putBack(undo.before.tasks, undo.after.tasks, current.tasks, stamp) }

export function bulkPrompt(request: string, data: PlannerData, today: DateString): string {
  const lists = liveLists(data)
  const listIds = new Set(lists.map((l) => l.id))
  const tasks = live(data.tasks).filter((t) => listIds.has(t.listId)).map((t) => ({
    id: t.id, list: t.listId, title: t.title, done: t.done, due: t.due, starred: t.important,
    completed: t.completedAt === null ? null : t.completedAt.slice(0, 10),
  }))
  return [
    'You help a person change their to-do lists in the app Planner. Today is ' + today + '.',
    'Their request: ' + request.trim(),
    'Their lists, as JSON: ' + JSON.stringify(lists.map((l) => ({ id: l.id, name: l.name }))),
    'Their tasks, as JSON: ' + JSON.stringify(tasks),
    'Answer with only a JSON array of changes, and nothing else. Each change is one of these, using the ids above:',
    '{"kind":"addTask","list":"<list id>","title":"<title>","due":"<YYYY-MM-DD, optional>"}',
    '{"kind":"editTask","task":"<task id>","title":"<new title, optional>","due":"<YYYY-MM-DD, or null to clear it, optional>","important":<true or false, optional>}',
    '{"kind":"moveTask","task":"<task id>","list":"<list id>"}',
    '{"kind":"deleteTask","task":"<task id>"}',
    '{"kind":"addList","name":"<name>"}',
    '{"kind":"renameList","list":"<list id>","name":"<new name>"}',
    '{"kind":"deleteList","list":"<list id>"}',
    '{"kind":"mergeLists","from":"<list id>","into":"<list id>"}',
    '{"kind":"mergeTasks","tasks":["<task id>"],"into":"<task id>"}',
    '{"kind":"orderLists","lists":["<every list id, in the new order>"]}',
    'Make only the changes the request asks for. If nothing should change, answer [].',
  ].join('\n')
}

export function parseBulk(text: string, data: PlannerData): BulkAction[] {
  const first = text.indexOf('[')
  const last = text.lastIndexOf(']')
  if (first === -1 || last === -1 || first >= last) {
    throw new PlannerError(BULK_UNREADABLE)
  }
  
  let parsed: unknown
  try {
    parsed = JSON.parse(text.slice(first, last + 1))
  } catch {
    throw new PlannerError(BULK_UNREADABLE)
  }
  
  if (!Array.isArray(parsed)) {
    throw new PlannerError(BULK_UNREADABLE)
  }
  
  const { isList, isTask, text: textFunc } = makeValidators(data)
  const actions: BulkAction[] = []
  for (const item of parsed) {
    if (typeof item !== 'object' || item === null) continue
    
    const obj = item as Record<string, unknown>
    
    // Validate kind
    if (typeof obj.kind !== 'string') continue
    
    let action: BulkAction | null = null
    
    switch (obj.kind) {
      case 'addTask': {
        const list = typeof obj.list === 'string' ? obj.list : ''
        const title = textFunc(obj.title)
        if (list && title && isList(list)) {
          const due = typeof obj.due === 'string' && isValidDate(obj.due) ? obj.due : undefined
          action = { kind: 'addTask', list, title, ...(due !== undefined ? { due } : {}) }
        }
        break
      }
      
      case 'editTask': {
        const task = typeof obj.task === 'string' ? obj.task : ''
        if (task && isTask(task)) {
          const changes: Partial<{ title: string; due: DateString | null; important: boolean }> = {}
          if (typeof obj.title === 'string') {
            const trimmed = obj.title.trim()
            if (trimmed) changes.title = trimmed
          }
          if (obj.due === null || (typeof obj.due === 'string' && isValidDate(obj.due))) {
            changes.due = obj.due as DateString | null
          }
          if (typeof obj.important === 'boolean') {
            changes.important = obj.important
          }
          
          // At least one change required
          if (Object.keys(changes).length > 0) {
            action = { kind: 'editTask', task, ...changes }
          }
        }
        break
      }
      
      case 'moveTask': {
        const task = typeof obj.task === 'string' ? obj.task : ''
        const list = typeof obj.list === 'string' ? obj.list : ''
        if (task && list && isTask(task) && isList(list)) {
          const taskObj = live(data.tasks).find((t) => t.id === task)
          if (taskObj && taskObj.listId !== list) {
            action = { kind: 'moveTask', task, list }
          }
        }
        break
      }
      
      case 'deleteTask': {
        const task = typeof obj.task === 'string' ? obj.task : ''
        if (task && isTask(task)) {
          action = { kind: 'deleteTask', task }
        }
        break
      }
      
      case 'addList': {
        const name = textFunc(obj.name)
        if (name) {
          action = { kind: 'addList', name }
        }
        break
      }
      
      case 'renameList': {
        const list = typeof obj.list === 'string' ? obj.list : ''
        const name = textFunc(obj.name)
        if (list && name && isList(list)) {
          action = { kind: 'renameList', list, name }
        }
        break
      }
      
      case 'deleteList': {
        const list = typeof obj.list === 'string' ? obj.list : ''
        if (list && isList(list)) {
          action = { kind: 'deleteList', list }
        }
        break
      }
      
      case 'mergeLists': {
        const from = typeof obj.from === 'string' ? obj.from : ''
        const into = typeof obj.into === 'string' ? obj.into : ''
        if (from && into && from !== into && isList(from) && isList(into)) {
          action = { kind: 'mergeLists', from, into }
        }
        break
      }
      
      case 'mergeTasks': {
        const tasks = Array.isArray(obj.tasks) ? obj.tasks.filter((t: unknown) => typeof t === 'string') : []
        const into = typeof obj.into === 'string' ? obj.into : ''
        if (into && tasks.length > 0 && tasks.every((t) => isTask(t)) && !tasks.includes(into) && new Set(tasks).size === tasks.length) {
          action = { kind: 'mergeTasks', tasks, into }
        }
        break
      }
      
      case 'orderLists': {
        const lists = Array.isArray(obj.lists) ? obj.lists.filter((l: unknown) => typeof l === 'string') : []
        // Check that all lists are live and that we have exactly the right number of them
        if (lists.length > 0 && lists.every((l) => isList(l)) && new Set(lists).size === lists.length && lists.length === liveLists(data).length) {
          action = { kind: 'orderLists', lists }
        }
        break
      }
    }
    
    if (action) {
      actions.push(action)
      if (actions.length >= MAX_BULK) break
    }
  }
  
  return actions
}

export function describeBulk(action: BulkAction, data: PlannerData): string {
  const lists = new Map(data.lists.map((l) => [l.id, l.name]))
  const tasks = new Map(data.tasks.map((t) => [t.id, t.title]))
  
  switch (action.kind) {
    case 'addTask': {
      const listName = lists.get(action.list)
      if (!listName) return ''
      const parts = [`Add "${action.title}" to "${listName}"`]
      if (action.due) parts.push(`due ${action.due}`)
      return parts.join(', ')
    }
    
    case 'editTask': {
      const taskTitle = tasks.get(action.task)
      if (!taskTitle) return ''
      const parts: string[] = []
      
      if (action.title !== undefined) {
        parts.push(`rename it "${action.title}"`)
      }
      
      if (action.due === null) {
        parts.push('no due date')
      } else if (action.due !== undefined) {
        parts.push(`due ${action.due}`)
      }
      
      if (action.important !== undefined) {
        parts.push(action.important ? 'star it' : 'unstar it')
      }
      
      if (parts.length === 0) return ''
      
      return `Change "${taskTitle}": ${parts.join(', ')}`
    }
    
    case 'moveTask': {
      const taskTitle = tasks.get(action.task)
      const listName = lists.get(action.list)
      if (!taskTitle || !listName) return ''
      return `Move "${taskTitle}" to "${listName}"`
    }
    
    case 'deleteTask': {
      const taskTitle = tasks.get(action.task)
      if (!taskTitle) return ''
      return `Delete the task "${taskTitle}"`
    }
    
    case 'addList': {
      return `Add the list "${action.name}"`
    }
    
    case 'renameList': {
      const listName = lists.get(action.list)
      if (!listName) return ''
      return `Rename the list "${listName}" to "${action.name}"`
    }
    
    case 'deleteList': {
      const listName = lists.get(action.list)
      if (!listName) return ''
      const liveTasks = live(data.tasks).filter((t) => t.listId === action.list && !t.deleted)
      const count = liveTasks.length
      if (count === 0) {
        return `Delete the empty list "${listName}"`
      } else {
        const taskText = count === 1 ? '1 task' : `${count} tasks`
        return `Delete the list "${listName}" and its ${taskText}`
      }
    }
    
    case 'mergeLists': {
      const fromName = lists.get(action.from)
      const intoName = lists.get(action.into)
      if (!fromName || !intoName) return ''
      const liveTasks = live(data.tasks).filter((t) => t.listId === action.from && !t.deleted)
      const count = liveTasks.length
      if (count === 0) {
        return `Merge the empty list "${fromName}" into "${intoName}"`
      } else {
        const taskText = count === 1 ? '1 task' : `${count} tasks`
        return `Merge the list "${fromName}" into "${intoName}", moving its ${taskText}`
      }
    }
    
    case 'mergeTasks': {
      const intoTitle = tasks.get(action.into)
      if (!intoTitle) return ''
      const titles = action.tasks.map((id) => tasks.get(id)).filter(Boolean) as string[]
      if (titles.length === 0) return ''
      
      if (titles.length === 1) {
        return `Merge "${titles[0]}" into "${intoTitle}"`
      } else {
        const last = titles.pop()
        return `Merge "${titles.join('", "')}" and "${last}" into "${intoTitle}"`
      }
    }
    
    case 'orderLists': {
      const names = action.lists.map((id) => lists.get(id)).filter(Boolean) as string[]
      if (names.length === 0) return ''
      return `Put the lists in this order: "${names.join('", "')}"`  
    }
  }
}

export function startsTicked(action: BulkAction): boolean {
  switch (action.kind) {
    case 'deleteTask':
    case 'deleteList':
      return false
    default:
      return true
  }
}

export function applyBulk(data: PlannerData, actions: BulkAction[], newId: () => string, now: Date): PlannerData {
  let d = data
  
  for (const a of actions) {
    switch (a.kind) {
      case 'addTask': {
        d = addTask(d, a.list, a.title, newId(), now, a.due ? { due: a.due } : undefined)
        break
      }
      
      case 'editTask': {
        const changes: TaskChanges = {}
        if (a.title !== undefined) changes.title = a.title
        if (a.due !== undefined) changes.due = a.due
        if (a.important !== undefined) changes.important = a.important
        d = editTask(d, a.task, changes, now)
        break
      }
      
      case 'moveTask': {
        d = editTask(d, a.task, { listId: a.list }, now)
        break
      }
      
      case 'deleteTask': {
        d = deleteTask(d, a.task, now)
        break
      }
      
      case 'addList': {
        d = addList(d, a.name, newId(), now)
        break
      }
      
      case 'renameList': {
        d = renameList(d, a.list, a.name, now)
        break
      }
      
      case 'deleteList': {
        d = deleteList(d, a.list, now)
        break
      }
      
      case 'mergeLists': {
        // Move tasks first
        const tasksToMove = live(d.tasks).filter((t) => t.listId === a.from && !t.deleted)
        for (const task of tasksToMove) {
          d = editTask(d, task.id, { listId: a.into }, now)
        }
        // Then delete the from list
        d = deleteList(d, a.from, now)
        break
      }
      
      case 'mergeTasks': {
        const intoTask = d.tasks.find((t) => t.id === a.into && !t.deleted)
        if (!intoTask) break
        
        let notes = intoTask.notes
        
        // Process tasks in order to maintain correct step order
        for (const id of a.tasks) {
          const t = d.tasks.find((x) => x.id === id)!
          d = addStep(d, a.into, t.title, newId(), now)
          for (const st of t.steps) d = addStep(d, a.into, st.title, newId(), now)
          
          // Add notes
          if (t.notes) {
            if (notes) {
              notes += '\n\n' + t.title + ': ' + t.notes
            } else {
              notes = t.title + ': ' + t.notes
            }
          }
        }
        
        // Update the into task's notes
        d = editTask(d, a.into, { notes }, now)
        
        // Delete merged tasks
        for (const id of a.tasks) {
          if (id === a.into) continue
          d = deleteTask(d, id, now)
        }
        break
      }
      
      case 'orderLists': {
        d = orderLists(d, a.lists, now)
        break
      }
    }
  }
  
  return d
}

export function undoBulk(undo: BulkUndo, current: PlannerData, now: Date): PlannerData {
  const stamp = now.toISOString()
  return { 
    ...current, 
    lists: putBack(undo.before.lists, undo.after.lists, current.lists, stamp), 
    tasks: putBack(undo.before.tasks, undo.after.tasks, current.tasks, stamp) 
  }
}
