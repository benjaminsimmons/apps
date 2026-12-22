# planner decisions.ts

**File:** `src/planner/decisions.ts`
**Tests:** `tests/planner-decisions.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`

## Purpose
Ben's decisions on a task's documents: which round is current, and whether an approval of it holds ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)").

## Interface
```ts
import type { Task } from './types.ts'
import type { Decision, DocumentType, WorkDocument } from './workTypes.ts'
export function latestRound(task: Task, type: DocumentType): WorkDocument | undefined
export function decisionOn(task: Task, doc: WorkDocument): Decision | undefined
export function approved(task: Task, type: DocumentType): boolean
```

## Rules
- **rounds**: `latestRound` is the document of that type with the highest round (the later one when two share it); `decisionOn` is the last decision in `task.decisions` on that type and round; `approved` is true when the latest round's decision is `approve`.

## Out of scope
Writing decisions, which only the app does on Ben's button press.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Ben's decisions on a task's documents: which round is current, and whether an approval of it holds
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). */
import type { Task } from './types.ts'
import type { Decision, DocumentType, WorkDocument } from './workTypes.ts'

/** The latest round of the task's documents of `type`, or undefined when it has none. */
export function latestRound(task: Task, type: DocumentType): WorkDocument | undefined {
  return (task.work?.documents ?? []).filter((d) => d.type === type).reduce<WorkDocument | undefined>((best, d) => (best === undefined || d.round >= best.round ? d : best), undefined)
}

/** The latest decision on that round of that document, or undefined when Ben has not answered it. */
export function decisionOn(task: Task, doc: WorkDocument): Decision | undefined {
  return (task.decisions ?? []).filter((d) => d.documentType === doc.type && d.round === doc.round).at(-1)
}

/** True when the latest round of `type` has been approved, and the approval still holds. */
export function approved(task: Task, type: DocumentType): boolean {
  const doc = latestRound(task, type)
  return doc !== undefined && decisionOn(task, doc)?.answer === 'approve'
}
```
