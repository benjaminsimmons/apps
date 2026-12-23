import type { PlannerData, Task } from './types.ts'
import { bulkFields } from './bulkTaskFields.ts'

/** A task as Gemini reads it: every field it has, leaving out empty ones and attachment folders. */
export function taskForPrompt(t: Task, data: PlannerData): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: t.id, list: t.listId, title: t.title, done: t.done, due: t.due, starred: t.important,
    completed: t.completedAt === null ? null : t.completedAt.slice(0, 10),
  }
  if (t.notes !== '') out.notes = t.notes
  if (t.steps.length > 0) out.steps = t.steps.map((s) => ({ title: s.title, done: s.done }))
  if (t.doneWhen) out.doneWhen = t.doneWhen
  if (t.waiting) out.waiting = t.waiting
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
