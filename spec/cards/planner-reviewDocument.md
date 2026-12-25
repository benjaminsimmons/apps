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
export function lineComments(body: string, comments: Record<number, string>, other?: string): LineComment[]
```

## Rules
- **which**: for a live task, the latest round of `type` when it is one of `DOCUMENT_TYPES`; otherwise `toDecide(task)`, or else the document sent last; `null` when the task is not there, is deleted, or has no such document.
- **choices**: each line starting `Choice:` (any case) is a choice, numbered from 1: `Choice: Where does the switch go? Default: at the top` gives question `Where does the switch go?` and answer `at the top`; with no `Default:` the answer is `''`.
- **comments**: `lineComments` turns comments by line number into `LineComment`s in line order, each with its line's text and the comment trimmed; blank comments and line numbers outside the document are left out.
- **other** ("Planner: build reviews open as a short, structured page"): `other`, what is said about the whole document, comes last as line 0 with no text, when it is not blank.

## Out of scope
Writing the decision, which `workWaiting.ts` does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
/** Ben's comments, by line number (1 first), as a decision carries them: in line order, each with its line's text, blank ones left out. */
export function lineComments(body: string, comments: Record<number, string>): LineComment[] {
=======
/** Ben's comments, by line number (1 first), as a decision carries them: in line order, each with its line's text, blank ones left out,
 * then `other`, what he says about the whole document, as line 0. */
export function lineComments(body: string, comments: Record<number, string>, other = ''): LineComment[] {
>>>>>>> REPLACE
<<<<<<< SEARCH
  return Object.entries(comments)
=======
  const onLines = Object.entries(comments)
>>>>>>> REPLACE
<<<<<<< SEARCH
    .sort((a, b) => a.line - b.line)
}
=======
    .sort((a, b) => a.line - b.line)
  return other.trim() === '' ? onLines : [...onLines, { line: 0, text: '', comment: other.trim() }]
}
>>>>>>> REPLACE
```
