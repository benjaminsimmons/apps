import type { PlannerData } from './types.ts'
import type { BulkAction } from './bulkTypes.ts'
import { liveLists } from './views.ts'
import { readTaskFields } from './bulkTaskFields.ts'
import { isValidDate } from '../shared/dates.ts'
import { live } from '../shared/records.ts'
import { addProposal } from './proposals.ts'
import { cleanChange, isChange } from './proposalShape.ts'

function makeValidators(data: PlannerData) {
  const listIds = new Set(liveLists(data).map((l) => l.id))
  const isList = (id: unknown): id is string => typeof id === 'string' && listIds.has(id)
  const isTask = (id: unknown): id is string =>
    typeof id === 'string' && live(data.tasks).some((t) => t.id === id && listIds.has(t.listId))
  const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)
  return { isList, isTask, text }
}

/** One entry of Gemini's answer as a change, rebuilt with only its own fields; null when it is not a valid change to this data. */
export function readBulkAction(obj: Record<string, unknown>, data: PlannerData): BulkAction | null {
  const { isList, isTask, text: textFunc } = makeValidators(data)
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
      const found = isTask(task) ? live(data.tasks).find((t) => t.id === task) : undefined
      const fields = found ? readTaskFields(obj, data, found) : null
      if (fields) action = { kind: 'editTask', task, ...fields }
      break
    }

    case 'setListArea': {
      const list = typeof obj.list === 'string' ? obj.list : ''
      const area = obj.area === null || (typeof obj.area === 'string' && live(data.areas).some((a) => a.id === obj.area)) ? obj.area : undefined
      const was = data.lists.find((l) => l.id === list)
      if (isList(list) && area !== undefined && was && was.areaId !== area) action = { kind: 'setListArea', list, area }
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

    case 'propose': {
      // Checked by proposing it, so one that could never be accepted is left out now.
      if (!isChange(obj.change)) break
      const why = typeof obj.why === 'string' ? obj.why.trim() : ''
      try {
        addProposal(data, obj.change, why, 'check', new Date())
        action = { kind: 'propose', change: cleanChange(obj.change), why }
      } catch {
        action = null
      }
      break
    }
  }
  return action
}
