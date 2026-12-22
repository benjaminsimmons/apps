# planner reviewDocument.ts

**File:** `src/planner/reviewDocument.ts`
**Tests:** `tests/planner-reviewDocument.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/shared/records.ts`, `src/planner/decisions.ts`, `src/planner/workShape.ts`, `src/planner/workWaiting.ts`, `src/planner/workText.ts`

## Purpose
What the review page shows: the document to review, its choices with their defaults, and Ben's comments as a decision carries them ("Planner: a review page with a comment on each line").

## Interface
```ts
import type { PlannerData, Task } from './types.ts'
import type { LineComment, WorkDocument } from './workTypes.ts'
export interface Choice { line: number; question: string; answer: string }
export function reviewDocument(data: PlannerData, taskId: string, type?: string): { task: Task; doc: WorkDocument } | null
export function documentChoices(body: string): Choice[]
export function lineComments(body: string, comments: Record<number, string>): LineComment[]
```

## Rules
- **which**: for a live task, the latest round of `type` when it is one of `DOCUMENT_TYPES`; otherwise `toDecide(task)`, or else the document sent last; `null` when the task is not there, is deleted, or has no such document.
- **choices**: each line starting `Choice:` (any case) is a choice, numbered from 1: `Choice: Where does the switch go? Default: at the top` gives question `Where does the switch go?` and answer `at the top`; with no `Default:` the answer is `''`.
- **comments**: `lineComments` turns comments by line number into `LineComment`s in line order, each with its line's text and the comment trimmed; blank comments and line numbers outside the document are left out.

## Out of scope
Writing the decision, which `workWaiting.ts` does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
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

/** Ben's comments, by line number (1 first), as a decision carries them: in line order, each with its line's text, blank ones left out. */
export function lineComments(body: string, comments: Record<number, string>): LineComment[] {
  const lines = documentLines(body)
  return Object.entries(comments)
    .map(([n, comment]) => ({ line: Number(n), text: lines[Number(n) - 1] ?? '', comment: comment.trim() }))
    .filter((c) => c.comment !== '' && c.line >= 1 && c.line <= lines.length)
    .sort((a, b) => a.line - b.line)
}
```
