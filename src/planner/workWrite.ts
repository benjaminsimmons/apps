/** Saves a runner's work order on a task, as the runner sends it through Claude's edit tool. It never carries Ben's decisions,
 * a stage or the agent settings, and the steps and sent documents already there never change ("Planner: merge a copy file per agent, not only Claude's"). */
import type { PlannerData } from './types.ts'
import { PlannerError } from './lists.ts'
import { readWork } from './workShape.ts'
import type { WorkDocument, WorkOrder } from './workTypes.ts'
import { fingerprintOf } from './decisions.ts'

/** The parts only Planner writes, or works out, which a work order may never hold. */
const NOT_WORK = ['decisions', 'stage', 'agents', 'paused', 'claudeRunningLow', 'waitingLimit']

export const NOT_A_WORK_ORDER = 'This is not a work order: it needs roles, steps, checks, cost and documents.'
export const ONLY_PLANNER = 'A work order cannot hold decisions, a stage or the agent settings: only Planner writes them.'
export const STEPS_KEPT = 'A work order\'s steps are only ever added to: a step already there cannot change or go.'
export const SENT_KEPT = 'A sent document is never changed: send a correction as the next round.'
export const ROUND_TAKEN = 'Two documents share a type and round: send a correction as the next round.'

/** The same sent document, whether or not Planner has moved its text to a file of its own since the runner read it. */
const sameDocument = (a: WorkDocument, b: WorkDocument): boolean =>
  a.type === b.type && a.round === b.round && a.submittedAt === b.submittedAt && a.by === b.by && fingerprintOf(a) === fingerprintOf(b)
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)
const count = (v: unknown, key: string): number => {
  const list = (v as Record<string, unknown>)[key]
  return Array.isArray(list) ? list.length : 0
}
/** True when reading left out a step, check or document the runner sent, so nothing it sent is lost without a word. */
const dropped = (raw: unknown, read: WorkOrder): boolean => ['steps', 'checks', 'documents'].some((k) => count(raw, k) !== read[k as 'steps' | 'checks' | 'documents'].length)

/** The data with the task's work order replaced by `work`, read as `readWork` reads a file. A task that is not there, or is deleted,
 * leaves the data as it was. Refuses anything that is not a work order, one holding a part only Planner writes, one that changes or drops
 * a step already there, one that changes or drops a document already sent, one with two documents of the same type and round,
 * and one with a step, check or document that cannot be read. */
export function setWork(data: PlannerData, taskId: string, work: unknown, now: Date): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && t.deleted !== true)
  if (task === undefined) return data
  if (typeof work === 'object' && work !== null && NOT_WORK.some((k) => k in work)) throw new PlannerError(ONLY_PLANNER)
  const next = readWork(work)
  if (next === undefined || dropped(work, next)) throw new PlannerError(NOT_A_WORK_ORDER)
  if (new Set(next.documents.map((d) => d.type + ':' + d.round)).size < next.documents.length) throw new PlannerError(ROUND_TAKEN)
  const before = task.work
  if (before !== undefined) {
    if (before.steps.some((s, i) => !same(s, next.steps[i]))) throw new PlannerError(STEPS_KEPT)
    if (before.documents.some((d) => !next.documents.some((n) => sameDocument(n, d)))) throw new PlannerError(SENT_KEPT)
  }
  // The task's own version of a sent document stays, so a write that crosses the move neither fails nor undoes it.
  const documents = next.documents.map((n) => before?.documents.find((d) => sameDocument(n, d)) ?? n)
  // Only the app presses Try again, so a runner that read the task before it was pressed does not undo it.
  const saved: WorkOrder = { ...next, documents, triedAgainAt: before?.triedAgainAt }
  if (saved.triedAgainAt === undefined) delete saved.triedAgainAt
  // Nor does it put back a task taken out of the queue since, whatever it sent.
  delete saved.queue
  if (before?.queue !== undefined) saved.queue = before.queue
  const at = now.toISOString()
  return { ...data, tasks: data.tasks.map((t) => (t.id === taskId ? { ...t, work: saved, updatedAt: at } : t)) }
}
