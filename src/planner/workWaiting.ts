/** The documents waiting for Ben's answer, and writing that answer: Approve, or Send back with a comment
 * ("Planner: approve or send back from Waiting for Ben"). */
import type { PlannerData, Task, Waiting } from './types.ts'
import type { Decision, DocumentType, LineComment, WorkDocument } from './workTypes.ts'
import { PlannerError } from './lists.ts'
import { activeTasks } from './views.ts'
import { waitingTasks } from './waiting.ts'
import { codingOn } from './codingSetting.ts'
import { stage } from './stage.ts'
import { onTestSite } from './onTestSite.ts'
import { decisionFor, decisionOn, latestRound } from './decisions.ts'

/** A task and the round of the document it waits for Ben to answer. */
export interface WorkToDecide {
  task: Task
  doc: WorkDocument
}

export const SAY_WHAT = 'Say what should change before sending it back.'

/** The document the task waits for Ben to answer, or undefined: the latest round of its cards when they need approving
 * and were not sent back, or the latest build review when its stage is waiting for Ben. */
export function toDecide(task: Task): WorkDocument | undefined {
  const now = stage(task)
  if (now === 'waiting for Ben') return latestRound(task, 'build review')
  const cards = latestRound(task, 'cards')
  if (now === 'cards' && cards !== undefined && decisionOn(task, cards)?.answer !== 'send back') return cards
  return undefined
}

/** Every open task waiting for Ben's answer on a document, in Planner's usual order; a build only once it is on the
 * test site, so he can try it when he is told of it. */
export function workWaiting(data: PlannerData): WorkToDecide[] {
  return activeTasks(data).filter((t) => !t.done).flatMap((task) => {
    const doc = toDecide(task)
    return doc === undefined || (doc.type === 'build review' && !onTestSite(task)) ? [] : [{ task, doc }]
  })
}

/** The other tasks App Builder's Waiting for you lists: those with the Waiting for you field set, but for those whose work order
 * waits, which show once, in App Builder. */
export function plainWaiting(data: PlannerData): Record<Waiting, Task[]> {
  const inWork = new Set(codingOn(data) ? workWaiting(data).map((w) => w.task.id) : [])
  const { plan, build } = waitingTasks(data)
  return { plan: plan.filter((t) => !inWork.has(t.id)), build: build.filter((t) => !inWork.has(t.id)) }
}

/** Records Ben's answer on the latest round of the task's `type` document, tied to its exact text.
 * Send back needs a comment that is not blank. A task or document that is not there leaves the data as it was. */
export function decide(data: PlannerData, taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[], now: Date): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && t.deleted !== true)
  const doc = task === undefined ? undefined : latestRound(task, type)
  if (task === undefined || doc === undefined) return data
  const said = comments.map((c) => ({ ...c, comment: c.comment.trim() })).filter((c) => c.comment !== '')
  if (answer === 'send back' && said.length === 0) throw new PlannerError(SAY_WHAT)
  const updated = { ...task, decisions: [...(task.decisions ?? []), decisionFor(doc, answer, now, said)], updatedAt: now.toISOString() }
  return { ...data, tasks: data.tasks.map((t) => (t.id === taskId ? updated : t)) }
}
