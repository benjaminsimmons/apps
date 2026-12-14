import type { DateString, PlannerData, Priority, Repeat, Task } from './types.ts'
import { PlannerError } from './lists.ts'
import { isValidDate, nextDate, todayString } from './dates.ts'
import { listTasks, splitDone } from './views.ts'

export const MAX_TITLE = 200
export const MAX_NOTES = 5000
export const MAX_DONE_WHEN = 500

const REMIND = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/

export interface TaskChanges {
  title?: string
  listId?: string
  due?: DateString | null
  remind?: string | null
  repeat?: Repeat
  notes?: string
  important?: boolean
  priority?: Priority
  focusId?: string | null
  myDay?: DateString | null
  doneWhen?: string
}

export function checkTitle(title: string): string {
  const trimmed = title.trim()
  if (!trimmed) {
    throw new PlannerError('Write what the task is.')
  }
  if (trimmed.length > MAX_TITLE) {
    throw new PlannerError('Tasks can be at most 200 characters.')
  }
  return trimmed
}

function checkChanges(data: PlannerData, changes: TaskChanges): TaskChanges {
  const out: TaskChanges = { ...changes }
  if (changes.title !== undefined) out.title = checkTitle(changes.title)
  if (changes.listId !== undefined && !data.lists.some((l) => l.id === changes.listId && !l.deleted))
    throw new PlannerError('That list no longer exists.')
  if (changes.due !== undefined && changes.due !== null && !isValidDate(changes.due))
    throw new PlannerError('Choose a real date for the due date.')
  if (changes.remind !== undefined && changes.remind !== null) {
    const match = changes.remind.match(REMIND)
    if (!match) {
      throw new PlannerError('Choose a real date and time for the reminder.')
    }
    const datePart = match[1]
    if (!isValidDate(datePart)) {
      throw new PlannerError('Choose a real date and time for the reminder.')
    }
    const hours = parseInt(match[2], 10)
    const minutes = parseInt(match[3], 10)
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      throw new PlannerError('Choose a real date and time for the reminder.')
    }
  }
  if (changes.notes !== undefined && changes.notes.length > MAX_NOTES) {
    throw new PlannerError('Notes can be at most 5,000 characters.')
  }
  if (changes.myDay !== undefined && changes.myDay !== null && !isValidDate(changes.myDay)) {
    throw new PlannerError('Choose a real date for the due date.')
  }
  if (changes.doneWhen !== undefined) {
    const trimmed = changes.doneWhen.trim()
    if (trimmed.length > MAX_DONE_WHEN) {
      throw new PlannerError('Keep "Done when" under 500 characters.')
    }
    out.doneWhen = trimmed
  }
  return out
}

function findLive(data: PlannerData, taskId: string): Task | null {
  return data.tasks.find((t) => t.id === taskId && !t.deleted) ?? null
}

function replaceTask(data: PlannerData, task: Task): PlannerData {
  return { ...data, tasks: data.tasks.map((t) => (t.id === task.id ? task : t)) }
}

export function addTask(data: PlannerData, listId: string, title: string, id: string, now: Date, extra?: TaskChanges): PlannerData {
  checkChanges(data, { listId })
  const checkedTitle = checkTitle(title)
  const checkedExtra = extra ? checkChanges(data, extra) : {}
  
  const newTask: Task = {
    id,
    listId,
    title: checkedTitle,
    done: false,
    important: false,
    myDay: null,
    due: null,
    remind: null,
    repeat: 'none',
    notes: '',
    steps: [],
    priority: '',
    focusId: null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    completedAt: null,
    ...checkedExtra,
  }
  
  if (checkedExtra.doneWhen === '') {
    delete newTask.doneWhen
  }
  
  return { ...data, tasks: [...data.tasks, newTask] }
}

export function editTask(data: PlannerData, taskId: string, changes: TaskChanges, now: Date): PlannerData {
  const task = findLive(data, taskId)
  if (!task) return data
  
  const checked = checkChanges(data, changes)
  const updatedAt = now.toISOString()
  
  const next: Task = { ...task, ...checked, updatedAt }
  if (next.doneWhen === '') delete next.doneWhen
  
  return replaceTask(data, next)
}

export function completeTask(data: PlannerData, taskId: string, newId: string, now: Date): PlannerData {
  const task = findLive(data, taskId)
  if (!task) return data
  
  const today = todayString(now)
  const isCompleting = !task.done
  const updated = {
    ...task,
    done: isCompleting,
    completedAt: isCompleting ? now.toISOString() : null,
    updatedAt: now.toISOString(),
  }
  
  let result = replaceTask(data, updated)
  
  if (isCompleting && task.repeat !== 'none') {
    const due = task.due ? nextDate(task.due, task.repeat) : nextDate(today, task.repeat)
    const remind = task.remind ? 
      `${nextDate(task.remind.substring(0, 10), task.repeat)}T${task.remind.substring(11, 16)}` : null
    
    const newTask: Task = {
      ...task,
      id: newId,
      done: false,
      completedAt: null,
      myDay: null,
      steps: task.steps.map(s => ({ ...s, done: false })),
      due,
      remind,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    }
    
    result = { ...result, tasks: [...result.tasks, newTask] }
  }
  
  return result
}

export function deleteTask(data: PlannerData, taskId: string, now: Date): PlannerData {
  const task = findLive(data, taskId)
  if (!task) return data
  
  const updated = { ...task, deleted: true, updatedAt: now.toISOString() }
  return replaceTask(data, updated)
}

export function moveTask(data: PlannerData, taskId: string, direction: 'up' | 'down', now: Date): PlannerData {
  const task = findLive(data, taskId)
  if (task === null || task.done) return data
  const order = splitDone(listTasks(data, task.listId)).open.map((t) => t.id)
  const at = order.indexOf(taskId)
  const to = direction === 'up' ? at - 1 : at + 1
  if (at < 0 || to < 0 || to >= order.length) return data
  ;[order[at], order[to]] = [order[to], order[at]]
  const stamp = now.toISOString()
  return { ...data, tasks: data.tasks.map((t) => {
    const place = order.indexOf(t.id) + 1
    return place === 0 || t.rank === place ? t : { ...t, rank: place, updatedAt: stamp }
  }) }
}
