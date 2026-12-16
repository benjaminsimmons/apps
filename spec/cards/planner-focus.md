# planner focus.ts

**File:** `src/planner/focus.ts`
**Tests:** `tests/planner-focus.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/dates.ts`, `src/shared/records.ts`

## Purpose
The planning extras, used when they are switched on in settings: areas (groups of lists, such as Home and Work)
and Focus plans (a goal, the dates it runs, and the tasks picked for it). Pure functions that return new data.
"Live" means not marked `deleted: true`.

## Interface
```ts
import type { DateString, FocusPlan, PlannerData } from './types.ts'

export const MAX_GOAL = 300

export function setExtras(data: PlannerData, on: boolean): PlannerData
export function addArea(data: PlannerData, name: string, id: string, now: Date): PlannerData
export function deleteArea(data: PlannerData, areaId: string, now: Date): PlannerData
export function addPlan(data: PlannerData, name: string, goal: string, start: DateString, end: DateString, id: string, now: Date): PlannerData
export function finishPlan(data: PlannerData, planId: string, now: Date): PlannerData
export function currentPlan(data: PlannerData, today: DateString): FocusPlan | null
export function openPlans(data: PlannerData): FocusPlan[]
export function planProgress(data: PlannerData, planId: string): { done: number; total: number }
```

## Rules
- **extras**: `setExtras` returns new data with `settings.extras` set to `on`.
- **add-area**: checks the name with `checkName(name, 'area', names of live areas)` from `lists.ts` and appends `{ id, name, updatedAt: now.toISOString() }` to `areas`.
- **delete-area**: marks the area `deleted: true` with `updatedAt`, and sets `areaId: null` (with `updatedAt`) on every list that had it. A missing area id returns the same data object.
- **add-plan**: checks the name with `checkName(name, 'Focus plan', names of live plans)`. The goal is trimmed; longer than `MAX_GOAL` throws `PlannerError('Goals can be at most 300 characters.')`. `start` and `end` must both pass `isValidDate`, or it throws `PlannerError('Choose real start and end dates.')`; `end` before `start` throws `PlannerError('The end date must be on or after the start date.')`. It appends `{ id, name, goal, start, end, finished: false, updatedAt }` to `plans`. Checks run in that order.
- **finish-plan**: sets the plan's `finished: true` with `updatedAt`, and sets `focusId: null` (with `updatedAt`) on its live tasks that are not done, so they go back to being ordinary tasks. Done tasks keep their `focusId`, and so do tasks marked `deleted: true`: return those task objects unchanged. Example: in a plan with an open task, a done task and a deleted open task, only the open task's `focusId` becomes null. A missing plan id returns the same data object.
- **current-plan**: the first live plan that is not finished and whose `start` is on or before `today`, or else the first live plan not finished, or null.
- **open-plans**: `openPlans` returns every live plan that is not finished, sorted by `start` (earliest first); plans with the same `start` keep their order in the file. Example: plans starting `2027-03-05`, `2027-03-01`, `2027-03-01` (in that file order, ids a, b, c) return b, c, a. Finished or deleted plans are left out; none returns `[]`.
- **progress**: counts the plan's live tasks: `total` is all of them, `done` the done ones.
- **never-mutates**: no function changes its input.

## Out of scope
Adding tasks to a plan (editing a task's `focusId` does that), velocity, charts.
