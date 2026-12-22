# planner rounds.ts

**File:** `src/planner/rounds.ts`
**Tests:** `tests/planner-rounds.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/lists.ts`, `src/planner/decisions.ts`

## Purpose
Adds a document to a task's work order as a new round. A sent document is never edited: a correction is a new round ("Planner: documents in rounds, each approval tied to the exact text").

## Interface
```ts
import type { PlannerData } from './types.ts'
import type { AgentName, DocumentType } from './workTypes.ts'
export function addRound(data: PlannerData, taskId: string, type: DocumentType, body: string, by: AgentName, now: Date): PlannerData
```

## Rules
- **next-round**: the document is added after the task's other documents, with round one more than `latestRound(task, type)` (1 for the first), `submittedAt` and the task's `updatedAt` the ISO time of `now`; the earlier documents are untouched.
- **new-work**: a task with no work order gets an empty one (no roles, steps or checks, a cost of 0) holding just the document.
- **refused**: a body that is blank once trimmed throws a `PlannerError` reading `Write the document first: it is blank.`; a task that is not there, or is deleted, leaves the data as it was (the same object).

## Out of scope
Editing a sent document, which nothing may do.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Adds a document to a task's work order as a new round. A sent document is never edited: a correction is a new round
 * ("Planner: documents in rounds, each approval tied to the exact text"). */
import type { PlannerData } from './types.ts'
import type { AgentName, DocumentType, WorkOrder } from './workTypes.ts'
import { PlannerError } from './lists.ts'
import { latestRound } from './decisions.ts'

const NEW_WORK: WorkOrder = { roles: {}, steps: [], checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 0 }, documents: [] }

/** The data with the document added to the task as the next round of its type (1 for the first), the earlier rounds untouched.
 * A task that is not there, or is deleted, leaves the data as it was; a blank body is refused. */
export function addRound(data: PlannerData, taskId: string, type: DocumentType, body: string, by: AgentName, now: Date): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && t.deleted !== true)
  if (task === undefined) return data
  if (body.trim() === '') throw new PlannerError('Write the document first: it is blank.')
  const work = task.work ?? NEW_WORK
  const round = (latestRound(task, type)?.round ?? 0) + 1
  const at = now.toISOString()
  const updated = { ...task, work: { ...work, documents: [...work.documents, { type, round, body, submittedAt: at, by }] }, updatedAt: at }
  return { ...data, tasks: data.tasks.map((t) => (t.id === taskId ? updated : t)) }
}
```
