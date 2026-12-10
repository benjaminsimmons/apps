import { PlannerError } from './lists.ts'
import type { DateString, PlannerData, Priority, Repeat, Task } from './types.ts'
import { isValidDate, nextDate, todayString } from './dates.ts'

export const MAX_TITLE = 200
export const MAX_NOTES = 5000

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
    const match = REMIND.exec(changes.remind)
    if (!match) {
      throw new PlannerError('Choose a real date and time for the reminder.')
    }
    const datePart = match[1]
    const hour = parseInt(match[2], 10)
    const minute = parseInt(match[3], 10)
    if (!isValidDate(datePart) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      throw new PlannerError('Choose a real date and time for the reminder.')
    }
  }
  if (changes.notes !== undefined && changes.notes.length > MAX_NOTES) {
    throw new PlannerError('Notes can be at most 5,000 characters.')
  }
  if (changes.myDay !== undefined && changes.myDay !== null && !isValidDate(changes.myDay))
    throw new PlannerError('Choose a real date for the due date.')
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
  const baseTask: Task = {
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
  }
  
  const checkedExtra = checkChanges(data, extra ?? {})
  const task = { ...baseTask, ...checkedExtra }
  
  return { ...data, tasks: [...data.tasks, task] }
}

export function editTask(data: PlannerData, taskId: string, changes: TaskChanges, now: Date): PlannerData {
  const task = findLive(data, taskId)
  if (!task) return data
  
  const checked = checkChanges(data, changes)
  const updated = { ...task, ...checked, updatedAt: now.toISOString() }
  
  return replaceTask(data, updated)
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
