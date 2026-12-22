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
- **new-work**: `newWork` has, for each of `ROLES` (from `./workShape.ts`), the first agent of `ladderInUse(data, role, now)` (from `./agentSettings.ts`), so Claude running low puts Gemini first for fixing and cards; no steps, checks or documents; a cost of nothing; and `startedAt`, the ISO time of `now`.
- **can-start**: `canStart` is true for a task that is not done, not deleted, and has no `work`.
- **start**: `startWork` gives each task named that can start a `newWork` and its own change time (`touch` from `../shared/records.ts`); every other task stays the same object.
- **nothing**: when none of the tasks named can start, it throws a `PlannerError` (from `./lists.ts`) with `NOTHING_TO_START` (`Work has already started on these tasks, or they are done.`).
- **plan**: `planTasksToStart` is the tasks of `activeTasks(data)` (from `./views.ts`) whose `focusId` is the plan's id and that can start, in that order.

## Out of scope
Running the work, which the runner on the person's computer does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Start work from Planner: a new work order on a task, or on each open task of a Focus plan, with who does each role
 * from the Agents page ("Planner: start work on a task or a Focus plan from Planner"). */
import type { PlannerData, Task } from './types.ts'
import type { AgentName, Role, WorkOrder } from './workTypes.ts'
import { ROLES } from './workShape.ts'
import { ladderInUse } from './agentSettings.ts'
import { activeTasks } from './views.ts'
import { PlannerError } from './lists.ts'
import { touch } from '../shared/records.ts'

/** A new work order: the first agent in use for each role on the Agents page, no steps, checks or documents yet. */
export function newWork(data: PlannerData, now: Date): WorkOrder {
  const roles: Partial<Record<Role, AgentName>> = {}
  for (const role of ROLES) {
    const first = ladderInUse(data, role, now)[0]
    if (first !== undefined) roles[role] = first
  }
  return { roles, steps: [], checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 0 }, documents: [], startedAt: now.toISOString() }
}

/** True when work can start on the task: it is open, not deleted, and has no work order yet. */
export function canStart(task: Task): boolean {
  return task.work === undefined && !task.done && task.deleted !== true
}

export const NOTHING_TO_START = 'Work has already started on these tasks, or they are done.'

/** Starts work on each task named that can start, each with its own change time; the others are left as they were.
 * Throws when none of them can start. */
export function startWork(data: PlannerData, taskIds: string[], now: Date): PlannerData {
  const ids = new Set(taskIds)
  if (!data.tasks.some((t) => ids.has(t.id) && canStart(t))) throw new PlannerError(NOTHING_TO_START)
  return { ...data, tasks: data.tasks.map((t) => (ids.has(t.id) && canStart(t) ? touch({ ...t, work: newWork(data, now) }, now) : t)) }
}

/** The open tasks of the Focus plan that have no work order yet, in Planner's usual order. */
export function planTasksToStart(data: PlannerData, planId: string): Task[] {
  return activeTasks(data).filter((t) => t.focusId === planId && canStart(t))
}
```
