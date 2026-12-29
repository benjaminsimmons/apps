/** Ben's decisions on a task's documents: which round is current, and whether an approval of it holds
 * ("Planner: documents in rounds, each approval tied to the exact text"). */
import type { Task } from './types.ts'
import type { Decision, DocumentType, LineComment, WorkDocument } from './workTypes.ts'
import { DOCUMENT_TYPES } from './workShape.ts'

/** A short hash of the exact text, 14 hex digits (cyrb53), so an approval is tied to the text approved. */
export function fingerprint(body: string): string {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < body.length; i++) {
    const c = body.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 2654435761)
    h2 = Math.imul(h2 ^ c, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0')
}

/** The document's fingerprint: of its text, or the one kept when a finished task's text was moved out of Planner's file. */
export const fingerprintOf = (doc: WorkDocument): string => doc.moved?.fingerprint ?? fingerprint(doc.body)

/** Ben's answer on that round of the document, tied to its exact text. Only the app makes one, when Ben presses a button. */
export function decisionFor(doc: WorkDocument, answer: Decision['answer'], now: Date, comments?: LineComment[]): Decision {
  const decision: Decision = { documentType: doc.type, round: doc.round, answer, fingerprint: fingerprintOf(doc), at: now.toISOString() }
  if (comments !== undefined && comments.length > 0) decision.comments = comments
  return decision
}

/** The latest round of the task's documents of `type`, or undefined when it has none. */
export function latestRound(task: Task, type: DocumentType): WorkDocument | undefined {
  return (task.work?.documents ?? []).filter((d) => d.type === type).reduce<WorkDocument | undefined>((best, d) => (best === undefined || d.round >= best.round ? d : best), undefined)
}

/** The latest decision on that round of that document, or undefined when Ben has not answered it. */
export function decisionOn(task: Task, doc: WorkDocument): Decision | undefined {
  return (task.decisions ?? []).filter((d) => d.documentType === doc.type && d.round === doc.round).at(-1)
}

const place = (type: DocumentType): number => DOCUMENT_TYPES.indexOf(type)

/** True when the latest round of `type` is approved and the approval holds: it was given to this exact text,
 * and no earlier document's current round (in the order the work makes them) was approved after it. An approval given
 * to an earlier round of that document is stale and does not count ("Planner: an approval counts only for the current round of a document"). */
export function approved(task: Task, type: DocumentType): boolean {
  const doc = latestRound(task, type)
  const d = doc === undefined ? undefined : decisionOn(task, doc)
  if (doc === undefined || d === undefined || d.answer !== 'approve' || d.fingerprint !== fingerprintOf(doc)) return false
  return !(task.decisions ?? []).some((e) => e.answer === 'approve' && place(e.documentType) < place(type) && e.at > d.at && e.round === latestRound(task, e.documentType)?.round)
}
