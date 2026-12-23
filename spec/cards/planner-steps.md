# planner steps.ts

**File:** `src/planner/steps.ts`
**Tests:** `tests/planner-steps.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/tasks.ts`

## Purpose
Steps break a task into smaller parts, each ticked off on its own. Pure functions that return new data.

## Interface
```ts
import type { PlannerData } from './types.ts'

export const MAX_STEPS = 50

export function addStep(data: PlannerData, taskId: string, title: string, stepId: string, now: Date): PlannerData
export function toggleStep(data: PlannerData, taskId: string, stepId: string, now: Date): PlannerData
export function deleteStep(data: PlannerData, taskId: string, stepId: string, now: Date): PlannerData
export function moveStep(data: PlannerData, taskId: string, stepId: string, direction: 'up' | 'down', now: Date): PlannerData
/** `ids` is every step id of the task, in the new order. */
export function orderSteps(data: PlannerData, taskId: string, ids: string[], now: Date): PlannerData
```

## Rules
- **add-step**: appends `{ id: stepId, title, done: false }` to the task's `steps`, with the title checked by `checkTitle` from `tasks.ts` (so it is trimmed, and blank or too long throws the same messages).
- **step-limit**: a task that already has `MAX_STEPS` steps throws `PlannerError('A task can have at most 50 steps.')` (from `lists.ts`).
- **toggle-step**: flips the step's `done`.
- **delete-step**: removes the step from `steps`.
- **move-step**: swaps the step with the one above (`up`) or below (`down`) it in `steps`; moving the first step up or the last down returns the same data object (#344 (Planner: reorder a task's steps)).
- **order-steps**: puts `steps` in the order of `ids`; if `ids` is not exactly the task's step ids, each once, it throws `PlannerError('Name each step once.')` (from `lists.ts`).
- **touch**: each change sets the task's `updatedAt` to `now.toISOString()`.
- **unknown-no-op**: a task id that is missing or deleted, or a step id the task does not have, returns the same data object (`===`).
- **never-mutates**: no function changes its input.

## Out of scope
Reordering steps, steps inside steps.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  const updatedSteps = ids.map((id) => stepsMap.get(id)!)
=======
  const updatedSteps = ids.flatMap((id) => { const s = stepsMap.get(id); return s === undefined ? [] : [s] })
>>>>>>> REPLACE
```
