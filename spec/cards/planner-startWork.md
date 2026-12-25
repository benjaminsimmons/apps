# planner startWork.ts

**File:** `src/planner/startWork.ts`
**Tests:** `tests/planner-startWork.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/workTypes.ts`, `src/planner/workShape.ts`, `src/planner/agentSettings.ts`, `src/planner/views.ts`, `src/planner/lists.ts`, `src/shared/records.ts`

## Purpose
Start work from Planner: a new work order on a task, or on each open task of a Focus plan, with who does each role from the Agents page ("Planner: start work on a task or a Focus plan from Planner").

## Interface
```ts
import type { PlannerData, Task } from './types.ts'
import type { WorkOrder } from './workTypes.ts'
export const NOTHING_TO_START: string
export function newWork(data: PlannerData, now: Date): WorkOrder
export function canStart(task: Task): boolean
export function startWork(data: PlannerData, taskIds: string[], now: Date): PlannerData
export function planTasksToStart(data: PlannerData, planId: string): Task[]
```

## Rules
- **new-work**: `newWork` has, for each of `ROLES` (from `./workShape.ts`), the first agent of `ladderInUse(data, role)` (from `./agentSettings.ts`), so Claude running low puts Gemini first for every role Claude would take first; no steps, checks or documents; a cost of nothing; and `startedAt`, the ISO time of `now`.
- **can-start**: `canStart` is true for a task that is not done, not deleted, and has no `work`.
- **start**: `startWork` gives each task named that can start a `newWork` and its own change time (`touch` from `../shared/records.ts`); every other task stays the same object.
- **nothing**: when none of the tasks named can start, it throws a `PlannerError` (from `./lists.ts`) with `NOTHING_TO_START` (`Work has already started on these tasks, or they are done.`).
- **plan**: `planTasksToStart` is the tasks of `activeTasks(data)` (from `./views.ts`) whose `focusId` is the plan's id and that can start, in that order.
- **dev-only**: `canStart(task, data)` is also false for a task outside the development areas (`isDevTask`), so `startWork` and `planTasksToStart` skip it; without `data` it is as before ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner").

## Out of scope
Running the work, which the runner on the person's computer does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { touch } from '../shared/records.ts'

=======
import { touch } from '../shared/records.ts'
import { isDevTask } from './codingSetting.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
/** True when work can start on the task: it is open, not deleted, and has no work order yet. */
export function canStart(task: Task): boolean {
  return task.work === undefined && !task.done && task.deleted !== true
=======
/** True when work can start on the task: it is open, not deleted, has no work order yet, and, given the data, is in a
 * development area ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner"). */
export function canStart(task: Task, data?: PlannerData): boolean {
  return task.work === undefined && !task.done && task.deleted !== true && (data === undefined || isDevTask(data, task))
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (!data.tasks.some((t) => ids.has(t.id) && canStart(t))) throw new PlannerError(NOTHING_TO_START)
  return { ...data, tasks: data.tasks.map((t) => (ids.has(t.id) && canStart(t) ? touch({ ...t, work: newWork(data, now) }, now) : t)) }
=======
  if (!data.tasks.some((t) => ids.has(t.id) && canStart(t, data))) throw new PlannerError(NOTHING_TO_START)
  return { ...data, tasks: data.tasks.map((t) => (ids.has(t.id) && canStart(t, data) ? touch({ ...t, work: newWork(data, now) }, now) : t)) }
>>>>>>> REPLACE
<<<<<<< SEARCH
  return activeTasks(data).filter((t) => t.focusId === planId && canStart(t))
=======
  return activeTasks(data).filter((t) => t.focusId === planId && canStart(t, data))
>>>>>>> REPLACE
```
