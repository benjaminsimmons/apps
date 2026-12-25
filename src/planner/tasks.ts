import type { DateString, PlannerData, Priority, Repeat, RepeatRule, Size, Task, Waiting } from './types.ts'
import { PlannerError } from './lists.ts'
import { isValidDate, todayString, nextDate, isRepeatRule } from './dates.ts'
import { parseTokens } from './estimates.ts'
import { listTasks, splitDone } from './views.ts'
import { checkCustom, mergeCustom, type CustomChanges } from './customFields.ts'

export const MAX_TITLE = 200
export const MAX_NOTES = 5000
export const MAX_DONE_WHEN = 500
export const MAX_SPEC_CARDS = 2000
export const MAX_BRANCH = 200
export const MAX_RELEASE_NOTE = 500

export interface TaskChanges {
  title?: string
  listId?: string
  due?: DateString | null
  remind?: string | null
  repeat?: Repeat
  /** Goes with `repeat: 'custom'`. */
  repeatRule?: RepeatRule
  notes?: string
  important?: boolean
  priority?: Priority
  focusId?: string | null
  myDay?: DateString | null
  doneWhen?: string
  /** Spec card names, one per line; blank removes them. */
  specCards?: string
  /** A git branch; blank removes it. */
  branch?: string
  /** One sentence for the sprint review of the task's Focus plan; blank removes it ("Planner: a sprint review page for a Focus plan"). */
  releaseNote?: string
  /** null removes the size. */
  estimate?: Size | null
  /** A number, or text such as `200k` read with `parseTokens`; null or blank text removes it. */
  tokenEstimate?: number | string | null
  tokensActual?: number | string | null
  /** Custom field values by field id, as typed or as values. Only the fields named change. */
  custom?: CustomChanges
  /** What Claude is waiting for Ben to do: `plan` or `build`; null clears it. */
  waiting?: Waiting | null
  /** The task's own layout, by id; null goes back to its list's layout. */
  layoutId?: string | null
}

const REMIND = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/

export function checkTitle(title: string): string {
  const trimmed = title.trim()
  if (trimmed === '') {
    throw new PlannerError('Write what the task is.')
  }
  if (trimmed.length > MAX_TITLE) {
    throw new PlannerError('Tasks can be at most 200 characters.')
  }
  return trimmed
}

function checkChanges(data: PlannerData, changes: TaskChanges, task?: Task): TaskChanges {
  const out: TaskChanges = { ...changes }
  if (changes.title !== undefined) out.title = checkTitle(changes.title)
  if (changes.listId !== undefined && !data.lists.some((l) => l.id === changes.listId && !l.deleted))
    throw new PlannerError('That list no longer exists.')
  if (changes.due !== undefined && changes.due !== null && !isValidDate(changes.due))
    throw new PlannerError('Choose a real date for the due date.')
  if ((changes.repeat === 'custom' || changes.repeatRule !== undefined) && !isRepeatRule(changes.repeatRule))
    throw new PlannerError('Choose how often the task repeats: a number from 1 to 99.')
  if (changes.remind !== undefined && changes.remind !== null) {
    const match = changes.remind.match(REMIND)
    if (!match) {
      throw new PlannerError('Choose a real date and time for the reminder.')
    }
    const datePart = match[1]
    if (!isValidDate(datePart)) {
      throw new PlannerError('Choose a real date and time for the reminder.')
    }
    const hour = parseInt(match[2], 10)
    const minute = parseInt(match[3], 10)
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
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
  if (changes.specCards !== undefined) {
    const lines = changes.specCards.split('\n').map((l) => l.trim()).filter((l) => l !== '').join('\n')
    if (lines.length > MAX_SPEC_CARDS) throw new PlannerError('Keep "Spec cards" under 2,000 characters.')
    out.specCards = lines
  }
  if (changes.branch !== undefined) {
    const trimmed = changes.branch.trim()
    if (trimmed.length > MAX_BRANCH) throw new PlannerError('Keep "Branch" under 200 characters.')
    out.branch = trimmed
  }
  if (changes.releaseNote !== undefined) {
    const trimmed = changes.releaseNote.trim()
    if (trimmed.length > MAX_RELEASE_NOTE) throw new PlannerError('Keep "Release note" under 500 characters.')
    out.releaseNote = trimmed
  }
  if (changes.estimate !== undefined && changes.estimate !== null && !['H', 'M', 'L'].includes(changes.estimate)) {
    throw new PlannerError('Choose a size of H, M or L.')
  }
  if (changes.tokenEstimate !== undefined) {
    if (typeof changes.tokenEstimate === 'string') {
      out.tokenEstimate = changes.tokenEstimate.trim() === '' ? null : parseTokens(changes.tokenEstimate)
    } else if (typeof changes.tokenEstimate === 'number') {
      if (changes.tokenEstimate < 0 || !Number.isInteger(changes.tokenEstimate)) {
        throw new PlannerError('Write tokens as a number, such as 200k or 1.5M.')
      }
    }
  }
  if (changes.tokensActual !== undefined) {
    if (typeof changes.tokensActual === 'string') {
      out.tokensActual = changes.tokensActual.trim() === '' ? null : parseTokens(changes.tokensActual)
    } else if (typeof changes.tokensActual === 'number') {
      if (changes.tokensActual < 0 || !Number.isInteger(changes.tokensActual)) {
        throw new PlannerError('Write tokens as a number, such as 200k or 1.5M.')
      }
    }
  }
  if (changes.custom !== undefined) out.custom = checkCustom(data, task?.custom, changes.custom)
  if (changes.waiting !== undefined && changes.waiting !== null && changes.waiting !== 'plan' && changes.waiting !== 'build')
    throw new PlannerError('Choose what is waiting: plan for a plan to approve, build for a build to check, or null for nothing.')
  if (changes.layoutId !== undefined && changes.layoutId !== null && changes.layoutId !== task?.layoutId && !(data.settings.layouts ?? []).some((l) => l.id === changes.layoutId))
    throw new PlannerError('That task layout no longer exists.')
  return out
}

function findLive(data: PlannerData, taskId: string): Task | null {
  return data.tasks.find((t) => t.id === taskId && !t.deleted) ?? null
}

function replaceTask(data: PlannerData, task: Task): PlannerData {
  return { ...data, tasks: data.tasks.map((t) => (t.id === task.id ? task : t)) }
}

type Loose = Omit<Task, 'custom' | 'estimate' | 'tokenEstimate' | 'tokensActual' | 'waiting' | 'layoutId'> &
  { custom?: CustomChanges; estimate?: Size | null; tokenEstimate?: number | string | null; tokensActual?: number | string | null; waiting?: Waiting | null; layoutId?: string | null }

function withChanges(task: Task, checked: TaskChanges, updatedAt: string): Task {
  const next: Loose = { ...task, ...checked, updatedAt }
  next.custom = checked.custom ? mergeCustom(task.custom, checked.custom) : task.custom
  if (next.custom === undefined) delete next.custom
  if (next.doneWhen === '') delete next.doneWhen
  if (next.specCards === '') delete next.specCards
  if (next.branch === '') delete next.branch
  if (next.releaseNote === '') delete next.releaseNote
  if (next.important === false) delete next.importantRank
  if (next.repeat !== 'custom') delete next.repeatRule
  for (const k of ['estimate', 'tokenEstimate', 'tokensActual', 'waiting', 'layoutId'] as const) if (next[k] === null) delete next[k]
  return next as Task
}

export function addTask(data: PlannerData, listId: string, title: string, id: string, now: Date, extra?: TaskChanges): PlannerData {
  checkChanges(data, { listId })
  const checkedTitle = checkTitle(title)
  const task: Task = {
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
  
  if (extra) {
    const { custom, ...checked } = checkChanges(data, extra)
    Object.assign(task, checked)
    const values = custom && mergeCustom(undefined, custom)
    if (values) task.custom = values
  }
  
  return { ...data, tasks: [...data.tasks, task] }
}

export function editTask(data: PlannerData, taskId: string, changes: TaskChanges, now: Date): PlannerData {
  const task = findLive(data, taskId)
  if (!task) return data
  
  const checked = checkChanges(data, changes, task)
  const updatedAt = now.toISOString()
  const updated = withChanges(task, checked, updatedAt)
  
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
    const due = task.due ? nextDate(task.due, task.repeat, task.repeatRule) : nextDate(today, task.repeat, task.repeatRule)
    const remind = task.remind ? 
      `${nextDate(task.remind.substring(0, 10), task.repeat, task.repeatRule)}T${task.remind.substring(11, 16)}` : null
    
    const newTask: Task = {
      ...task,
      id: newId,
      done: false,
      completedAt: null,
      myDay: null,
      steps: task.steps.map((s: { id: string; title: string; done: boolean }) => ({ ...s, done: false })),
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
  
  const updated = {
    ...task,
    deleted: true,
    updatedAt: now.toISOString(),
  }
  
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
