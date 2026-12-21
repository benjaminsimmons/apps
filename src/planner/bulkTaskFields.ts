import type { DateString, PlannerData, Priority, Repeat, Size, Task } from './types.ts'
import type { CustomChanges } from './customFields.ts'
import { completeTask, editTask, type TaskChanges } from './tasks.ts'
import { isValidDate } from '../shared/dates.ts'
import { live } from '../shared/records.ts'

/** The task fields a bulk change can set. Null, or '' for text and priority, clears one. */
export interface BulkTaskFields {
  title?: string
  due?: DateString | null
  important?: boolean
  done?: boolean
  notes?: string
  doneWhen?: string
  priority?: Priority
  /** A Focus plan's id. */
  focus?: string | null
  size?: Size | null
  /** YYYY-MM-DDTHH:MM in local time. */
  remind?: string | null
  repeat?: Exclude<Repeat, 'custom'>
  tokenEstimate?: number | null
  tokensActual?: number | null
  /** By custom field id; attachment fields are never set. */
  custom?: CustomChanges
}

const REPEATS = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly']
const PRIORITIES = ['', 'high', 'medium', 'low']
const SIZES = ['H', 'M', 'L']

/** The custom fields Gemini may read and set: live ones, never attachments (Planner sets those itself). */
export function bulkFields(data: PlannerData) {
  return live(data.fields ?? []).filter((f) => f.type !== 'attachment')
}

/** The fields as the changes `editTask` takes; `done` is not one of them. */
function taskChanges(f: BulkTaskFields): TaskChanges {
  const c: TaskChanges = {}
  if (f.title !== undefined) c.title = f.title
  if (f.due !== undefined) c.due = f.due
  if (f.important !== undefined) c.important = f.important
  if (f.notes !== undefined) c.notes = f.notes
  if (f.doneWhen !== undefined) c.doneWhen = f.doneWhen
  if (f.priority !== undefined) c.priority = f.priority
  if (f.focus !== undefined) c.focusId = f.focus
  if (f.size !== undefined) c.estimate = f.size
  if (f.remind !== undefined) c.remind = f.remind
  if (f.repeat !== undefined) c.repeat = f.repeat
  if (f.tokenEstimate !== undefined) c.tokenEstimate = f.tokenEstimate
  if (f.tokensActual !== undefined) c.tokensActual = f.tokensActual
  if (f.custom !== undefined) c.custom = f.custom
  return c
}

/** True when Planner itself would make this change to the task. */
function fits(data: PlannerData, task: Task, f: BulkTaskFields): boolean {
  try {
    editTask(data, task.id, taskChanges(f), new Date())
    return true
  } catch {
    return false
  }
}

const tokens = (v: unknown) => v === null || (typeof v === 'number' && Number.isInteger(v) && v >= 0)

/** The task fields in one of Gemini's changes, each checked on its own; null when none is usable. */
export function readTaskFields(obj: Record<string, unknown>, data: PlannerData, task: Task): BulkTaskFields | null {
  const plans = new Set(live(data.plans).map((p) => p.id))
  const found: BulkTaskFields = {}
  if (typeof obj.title === 'string' && obj.title.trim() !== '') found.title = obj.title.trim()
  if (obj.due === null || (typeof obj.due === 'string' && isValidDate(obj.due))) found.due = obj.due
  if (typeof obj.important === 'boolean') found.important = obj.important
  if (typeof obj.done === 'boolean' && obj.done !== task.done) found.done = obj.done
  if (typeof obj.notes === 'string') found.notes = obj.notes.trim()
  if (typeof obj.doneWhen === 'string') found.doneWhen = obj.doneWhen.trim()
  if (typeof obj.priority === 'string' && PRIORITIES.includes(obj.priority)) found.priority = obj.priority as Priority
  if (obj.focus === null || (typeof obj.focus === 'string' && plans.has(obj.focus))) found.focus = obj.focus
  if (obj.size === null || (typeof obj.size === 'string' && SIZES.includes(obj.size))) found.size = obj.size as Size | null
  if (obj.remind === null || typeof obj.remind === 'string') found.remind = obj.remind
  if (typeof obj.repeat === 'string' && REPEATS.includes(obj.repeat)) found.repeat = obj.repeat as BulkTaskFields['repeat']
  if (tokens(obj.tokenEstimate)) found.tokenEstimate = obj.tokenEstimate as number | null
  if (tokens(obj.tokensActual)) found.tokensActual = obj.tokensActual as number | null
  if (typeof obj.custom === 'object' && obj.custom !== null && !Array.isArray(obj.custom)) {
    const allowed = new Set(bulkFields(data).map((f) => f.id))
    const custom: CustomChanges = {}
    for (const [id, value] of Object.entries(obj.custom as Record<string, unknown>)) {
      if (!allowed.has(id)) continue
      if (value !== null && !['string', 'number', 'boolean'].includes(typeof value)) continue
      const one = { [id]: value as CustomChanges[string] }
      if (fits(data, task, { custom: one })) Object.assign(custom, one)
    }
    if (Object.keys(custom).length > 0) found.custom = custom
  }
  // Each field must be one Planner would set, so one wrong value never takes the others with it.
  const kept: BulkTaskFields = {}
  for (const [key, value] of Object.entries(found)) {
    const one = { [key]: value } as BulkTaskFields
    if (key === 'done' || key === 'custom' || fits(data, task, one)) Object.assign(kept, one)
  }
  return Object.keys(kept).length === 0 ? null : kept
}

const quoted = (text: string) => '"' + (text.length > 60 ? text.slice(0, 59) + '…' : text) + '"'

/** Each field as words for the list of suggested changes, in the order of `BulkTaskFields`. */
export function describeTaskFields(f: BulkTaskFields, data: PlannerData): string[] {
  const parts: string[] = []
  if (f.title !== undefined) parts.push(`rename it "${f.title}"`)
  if (f.due !== undefined) parts.push(f.due === null ? 'no due date' : `due ${f.due}`)
  if (f.important !== undefined) parts.push(f.important ? 'star it' : 'unstar it')
  if (f.done !== undefined) parts.push(f.done ? 'mark it done' : 'mark it not done')
  if (f.notes !== undefined) parts.push(f.notes === '' ? 'clear its notes' : 'notes ' + quoted(f.notes))
  if (f.doneWhen !== undefined) parts.push(f.doneWhen === '' ? 'clear "Done when"' : '"Done when" ' + quoted(f.doneWhen))
  if (f.priority !== undefined) parts.push(f.priority === '' ? 'no priority' : `priority ${f.priority}`)
  if (f.focus !== undefined) {
    const plan = data.plans.find((p) => p.id === f.focus)
    parts.push(f.focus === null || !plan ? 'take it out of its Focus plan' : `put it in the Focus plan "${plan.name}"`)
  }
  if (f.size !== undefined) parts.push(f.size === null ? 'no size' : `size ${f.size}`)
  if (f.remind !== undefined) parts.push(f.remind === null ? 'no reminder' : `remind at ${f.remind.replace('T', ' ')}`)
  if (f.repeat !== undefined) parts.push(f.repeat === 'none' ? 'stop it repeating' : `repeat it ${f.repeat}`)
  if (f.tokenEstimate !== undefined) parts.push(f.tokenEstimate === null ? 'no token estimate' : `token estimate ${f.tokenEstimate}`)
  if (f.tokensActual !== undefined) parts.push(f.tokensActual === null ? 'no tokens used' : `tokens used ${f.tokensActual}`)
  for (const [id, value] of Object.entries(f.custom ?? {})) {
    const name = data.fields?.find((field) => field.id === id)?.name ?? id
    parts.push(value === null ? `clear "${name}"` : `"${name}" ${quoted(value === true ? 'yes' : value === false ? 'no' : String(value))}`)
  }
  return parts
}

/** Sets the fields on the task; done and not done use Planner's own completing, so a repeating task comes back. */
export function applyTaskFields(data: PlannerData, taskId: string, f: BulkTaskFields, newId: () => string, now: Date): PlannerData {
  const changes = taskChanges(f)
  let d = Object.keys(changes).length > 0 ? editTask(data, taskId, changes, now) : data
  const task = d.tasks.find((t) => t.id === taskId)
  if (f.done !== undefined && task && task.done !== f.done) d = completeTask(d, taskId, newId(), now)
  return d
}

/** A task as Gemini reads it: every field it has, leaving out empty ones and attachment folders. */
export function taskForPrompt(t: Task, data: PlannerData): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: t.id, list: t.listId, title: t.title, done: t.done, due: t.due, starred: t.important,
    completed: t.completedAt === null ? null : t.completedAt.slice(0, 10),
  }
  if (t.notes !== '') out.notes = t.notes
  if (t.steps.length > 0) out.steps = t.steps.map((s) => ({ title: s.title, done: s.done }))
  if (t.doneWhen) out.doneWhen = t.doneWhen
  if (t.priority !== '') out.priority = t.priority
  if (t.focusId) out.focus = t.focusId
  if (t.estimate) out.size = t.estimate
  if (t.remind) out.remind = t.remind
  if (t.repeat !== 'none') out.repeat = t.repeat
  if (t.tokenEstimate !== undefined) out.tokenEstimate = t.tokenEstimate
  if (t.tokensActual !== undefined) out.tokensActual = t.tokensActual
  const allowed = new Set(bulkFields(data).map((f) => f.id))
  const custom = Object.fromEntries(Object.entries(t.custom ?? {}).filter(([id]) => allowed.has(id)))
  if (Object.keys(custom).length > 0) out.custom = custom
  return out
}
