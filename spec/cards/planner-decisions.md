# planner decisions.ts

**File:** `src/planner/decisions.ts`
**Tests:** `tests/planner-decisions.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/workShape.ts`

## Purpose
Ben's decisions on a task's documents: which round is current, and whether an approval of it holds, tied to the exact text approved ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)").

## Interface
```ts
import type { Task } from './types.ts'
import type { Decision, DocumentType, LineComment, WorkDocument } from './workTypes.ts'
export function fingerprint(body: string): string
export function decisionFor(doc: WorkDocument, answer: Decision['answer'], now: Date, comments?: LineComment[]): Decision
export function latestRound(task: Task, type: DocumentType): WorkDocument | undefined
export function decisionOn(task: Task, doc: WorkDocument): Decision | undefined
export function approved(task: Task, type: DocumentType): boolean
```

## Rules
- **rounds**: `latestRound` is the document of that type with the highest round (the later one when two share it); `decisionOn` is the last decision in `task.decisions` on that type and round.
- **fingerprint** ("Planner: documents in rounds, each approval tied to the exact text"): `fingerprint(body)` is a 53-bit cyrb53 hash of the exact text as 14 lower-case hex digits; the same text always gives the same digits.
- **decision-for**: `decisionFor(doc, answer, now, comments)` is a decision on that type and round with `fingerprint(doc.body)`, `at` the ISO time of `now`, and `comments` only when there are some. Only the app makes one, when Ben presses a button.
- **changed-text**: `approved(task, type)` is true only when the latest round's decision is `approve` and its fingerprint is `fingerprint` of that round's body as it is now, so changed text, or a new round, needs approving again.
- **earlier-again**: it is false, too, when any document earlier in the order of `DOCUMENT_TYPES` (from `./workShape.ts`) was approved after this approval.
- **stale-round** ("Planner: an approval counts only for the current round of a document"): only an approval of that earlier document's latest round counts for earlier-again; one given to an earlier round of it is stale and leaves this approval holding.

## Out of scope
Writing decisions, which only the app does on Ben's button press.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
 * and no earlier document (in the order the work makes them) was approved after it. */
=======
 * and no earlier document's current round (in the order the work makes them) was approved after it. An approval given
 * to an earlier round of that document is stale and does not count ("Planner: an approval counts only for the current round of a document"). */
>>>>>>> REPLACE
<<<<<<< SEARCH
  return !(task.decisions ?? []).some((e) => e.answer === 'approve' && place(e.documentType) < place(type) && e.at > d.at)
=======
  return !(task.decisions ?? []).some((e) => e.answer === 'approve' && place(e.documentType) < place(type) && e.at > d.at && e.round === latestRound(task, e.documentType)?.round)
>>>>>>> REPLACE
```
