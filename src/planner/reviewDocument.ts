/** What the review page shows: the document to review, its lines, its choices with their defaults, and Ben's comments
 * as a decision carries them ("Planner: a review page with a comment on each line"). */
import type { PlannerData, Task } from './types.ts'
import type { LineComment, WorkDocument } from './workTypes.ts'
import { live } from '../shared/records.ts'
import { latestRound } from './decisions.ts'
import { DOCUMENT_TYPES } from './workShape.ts'
import { toDecide } from './workWaiting.ts'
import { documentLines } from './workText.ts'

/** A choice in a document: a line starting `Choice:`, the question, and the default that applies if Ben says nothing. */
export interface Choice {
  /** The line's number, 1 first. */
  line: number
  question: string
  /** The text after `Default:` on the line, or '' when it names none. */
  answer: string
}

/** The task and the document to review: the latest round of `type` when one is named and known, otherwise the one
 * waiting for Ben's answer, otherwise the latest sent. Null when the task or document is not there. */
export function reviewDocument(data: PlannerData, taskId: string, type?: string): { task: Task; doc: WorkDocument } | null {
  const task = live(data.tasks).find((t) => t.id === taskId)
  if (task === undefined) return null
  const named = DOCUMENT_TYPES.find((t) => t === type)
  const latest = (task.work?.documents ?? []).reduce<WorkDocument | undefined>((best, d) => (best === undefined || d.submittedAt >= best.submittedAt ? d : best), undefined)
  const doc = named !== undefined ? latestRound(task, named) : toDecide(task) ?? latest
  return doc === undefined ? null : { task, doc }
}

/** The document's choices, in order. Example: `Choice: Which colour? Default: blue` gives question `Which colour?`, answer `blue`. */
export function documentChoices(body: string): Choice[] {
  return documentLines(body).flatMap((text, i) => {
    const m = /^\s*Choice:\s*(.*?)\s*(?:Default:\s*(.*?)\s*)?$/i.exec(text)
    return m === null ? [] : [{ line: i + 1, question: m[1], answer: m[2] ?? '' }]
  })
}

/** Ben's comments, by line number (1 first), as a decision carries them: in line order, each with its line's text, blank ones left out,
 * then `other`, what he says about the whole document, as line 0. */
export function lineComments(body: string, comments: Record<number, string>, other = ''): LineComment[] {
  const lines = documentLines(body)
  const onLines = Object.entries(comments)
    .map(([n, comment]) => ({ line: Number(n), text: lines[Number(n) - 1] ?? '', comment: comment.trim() }))
    .filter((c) => c.comment !== '' && c.line >= 1 && c.line <= lines.length)
    .sort((a, b) => a.line - b.line)
  return other.trim() === '' ? onLines : [...onLines, { line: 0, text: '', comment: other.trim() }]
}
