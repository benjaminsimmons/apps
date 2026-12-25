# planner workWaiting.ts

**File:** `src/planner/workWaiting.ts`
**Tests:** `tests/planner-workWaiting.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/lists.ts`, `src/planner/views.ts`, `src/planner/stage.ts`, `src/planner/onTestSite.ts`, `src/planner/decisions.ts`

## Purpose
The documents waiting for Ben's answer, and writing that answer: Approve, or Send back with a comment ("Planner: approve or send back from Waiting for Ben").

## Interface
```ts
import type { PlannerData, Task } from './types.ts'
import type { Decision, DocumentType, LineComment, WorkDocument } from './workTypes.ts'
export interface WorkToDecide { task: Task; doc: WorkDocument }
export const SAY_WHAT: string
export function toDecide(task: Task): WorkDocument | undefined
export function workWaiting(data: PlannerData): WorkToDecide[]
export function decide(data: PlannerData, taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[], now: Date): PlannerData
```

## Rules
- **to-decide**: `toDecide` is the latest build review when `stage(task)` is `waiting for Ben`; the latest round of the cards when the stage is `cards` and that round was not sent back; otherwise `undefined`.
- **list**: `workWaiting` is every task of `activeTasks(data)` that is not done and has something `toDecide`, in that order.
- **on-test** ("Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early"): `workWaiting` leaves out a build review while `onTestSite(task)` is false, so Ben is not told of a build he cannot try; cards are listed at once. `toDecide` itself is unchanged, for the review page.
- **approve**: `decide` appends `decisionFor(doc, answer, now, comments)` to the task's decisions, for the latest round of `type`, and sets `updatedAt` to now; only the app calls it, when Ben presses a button.
- **send-back**: comments are trimmed and blank ones dropped; Send back with none left throws a `PlannerError` with `SAY_WHAT` (`Say what should change before sending it back.`).
- **missing**: a task that is not there or deleted, or a document type it has no round of, leaves the data as it was (the same object).

## Out of scope
Merging an approved build, which the runner does when it sees the stage. The screen, which is `WorkToApprove.tsx` (named apart from this file because the Mac's file names ignore case).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { stage } from './stage.ts'
import { decisionFor, decisionOn, latestRound } from './decisions.ts'
=======
import { stage } from './stage.ts'
import { onTestSite } from './onTestSite.ts'
import { decisionFor, decisionOn, latestRound } from './decisions.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
/** Every open task waiting for Ben's answer on a document, in Planner's usual order. */
=======
/** Every open task waiting for Ben's answer on a document, in Planner's usual order; a build only once it is on the
 * test site, so he can try it when he is told of it. */
>>>>>>> REPLACE
<<<<<<< SEARCH
    return doc === undefined ? [] : [{ task, doc }]
=======
    return doc === undefined || (doc.type === 'build review' && !onTestSite(task)) ? [] : [{ task, doc }]
>>>>>>> REPLACE
```
