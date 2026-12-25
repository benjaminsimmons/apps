# planner StartWorkButtons.tsx

**File:** `src/planner/StartWorkButtons.tsx`
**Tests:** `tests/planner-StartWorkButtons.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/startWork.ts`

## Purpose
Start work buttons: one in Task details and one on each Focus plan. Each writes a work order to the person's own file, with who does each role from the Agents page, for the runner to pick up ("Planner: start work on a task or a Focus plan from Planner").

## Interface
```tsx
import type { JSX } from 'react'
import type { PlannerData, Task } from './types.ts'
export interface StartWorkButtonProps {
  task: Task
  onStart: (taskIds: string[]) => boolean
}
export function StartWorkButton({ task, onStart }: StartWorkButtonProps): JSX.Element | null
export interface PlanStartWorkProps {
  data: PlannerData
  planId: string
  planName: string
  onStart: (taskIds: string[]) => boolean
}
export function PlanStartWork({ data, planId, planName, onStart }: PlanStartWorkProps): JSX.Element | null
```

## Rules
- **task**: for a task `canStart` (from `./startWork.ts`) allows, a `<section className="start-work" aria-label="Start work">` with a line saying Start work writes a work order on this task, with who does each role from the Agents page, and that the runner picks it up; and a `Start work` button calling `onStart([task.id])`.
- **task-not-started**: when `onStart` returns false, a `role="status"` line `Planner could not start work on this task.`
- **task-started**: a task that cannot start gets nothing (`null`).
- **plan**: the ids are `planTasksToStart(data, planId)`; a `Start work on <n> tasks` button (`1 task` for one), labelled `Start work on <n> tasks: <planName>`, calls `onStart(ids)` and then shows a `role="status"` line `Work started on <n> tasks.`, or `Planner could not start work on this plan.` when it returned false. The line stays after the button goes.
- **plan-none**: with no task to start and nothing said yet, nothing (`null`).
- **dev-only**: given `data`, Start work shows only for a task in a development area ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner").

## Out of scope
Hiding the buttons when coding with AI is off.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  task: Task
  /** Starts work on the tasks named; true when it did. */
=======
  task: Task
  /** The file, so a task outside the development areas shows no Start work. */
  data?: PlannerData
  /** Starts work on the tasks named; true when it did. */
>>>>>>> REPLACE
<<<<<<< SEARCH
export function StartWorkButton({ task, onStart }: StartWorkButtonProps): JSX.Element | null {
=======
export function StartWorkButton({ task, data, onStart }: StartWorkButtonProps): JSX.Element | null {
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (!canStart(task)) return null
=======
  if (!canStart(task, data)) return null
>>>>>>> REPLACE
```
