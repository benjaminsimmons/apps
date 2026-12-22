# planner workWaiting.ts

**File:** `src/planner/workWaiting.ts`
**Tests:** `tests/planner-workWaiting.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/lists.ts`, `src/planner/views.ts`, `src/planner/stage.ts`, `src/planner/decisions.ts`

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
- **approve**: `decide` appends `decisionFor(doc, answer, now, comments)` to the task's decisions, for the latest round of `type`, and sets `updatedAt` to now; only the app calls it, when Ben presses a button.
- **send-back**: comments are trimmed and blank ones dropped; Send back with none left throws a `PlannerError` with `SAY_WHAT` (`Say what should change before sending it back.`).
- **missing**: a task that is not there or deleted, or a document type it has no round of, leaves the data as it was (the same object).

## Out of scope
Merging an approved build, which the runner does when it sees the stage. The screen, which is `WorkToApprove.tsx` (named apart from this file because the Mac's file names ignore case).

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** The documents waiting for Ben's answer, and writing that answer: Approve, or Send back with a comment
 * ("Planner: approve or send back from Waiting for Ben"). */
import type { PlannerData, Task } from './types.ts'
import type { Decision, DocumentType, LineComment, WorkDocument } from './workTypes.ts'
import { PlannerError } from './lists.ts'
import { activeTasks } from './views.ts'
import { stage } from './stage.ts'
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

/** Every open task waiting for Ben's answer on a document, in Planner's usual order. */
export function workWaiting(data: PlannerData): WorkToDecide[] {
  return activeTasks(data).filter((t) => !t.done).flatMap((task) => {
    const doc = toDecide(task)
    return doc === undefined ? [] : [{ task, doc }]
  })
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
```
