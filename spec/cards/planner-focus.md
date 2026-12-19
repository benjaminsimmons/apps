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
export function setMoveButtons(data: PlannerData, on: boolean): PlannerData
export function setAreaArchived(data: PlannerData, areaId: string, on: boolean, now: Date): PlannerData
export function addArea(data: PlannerData, name: string, id: string, now: Date): PlannerData
export function deleteArea(data: PlannerData, areaId: string, now: Date): PlannerData
export function addPlan(data: PlannerData, name: string, goal: string, start: DateString, end: DateString, id: string, now: Date): PlannerData
export function finishPlan(data: PlannerData, planId: string, now: Date): PlannerData
export function currentPlan(data: PlannerData, today: DateString): FocusPlan | null
export function openPlans(data: PlannerData): FocusPlan[]
export function runningPlans(data: PlannerData, today: DateString): FocusPlan[]
export function daysLeft(plan: FocusPlan, today: DateString): string
export function planProgress(data: PlannerData, planId: string): { done: number; total: number }
```

## Rules
- **extras**: `setExtras` returns new data with `settings.extras` set to `on`.
- **new-functions-place**: `setMoveButtons` and `setAreaArchived` are new: add them straight after `setExtras` as two whole new functions, and leave every other function as it is. They need the `moveButtons` and `archived` fields from `types.ts`.
- **move-buttons**: `setMoveButtons` returns new data with `settings.moveButtons` set to `on` ("Remove order arrows from steps as they are now sortable").
- **area-archived**: `setAreaArchived` sets `archived: true` on the live area when `on`, and deletes its `archived` key when not, with `updatedAt: now.toISOString()` ("Allow lists to be grouped for example I may want to have a group called archive where I put this in so they're off the screen but I can restore them into an active group"). A missing or deleted area id returns the same data object.
- **add-area**: checks the name with `checkName(name, 'area', names of live areas)` from `lists.ts` and appends `{ id, name, updatedAt: now.toISOString() }` to `areas`.
- **delete-area**: marks the area `deleted: true` with `updatedAt`, and sets `areaId: null` (with `updatedAt`) on every list that had it. A missing area id returns the same data object.
- **add-plan**: checks the name with `checkName(name, 'Focus plan', names of live plans)`. The goal is trimmed; longer than `MAX_GOAL` throws `PlannerError('Goals can be at most 300 characters.')`. `start` and `end` must both pass `isValidDate`, or it throws `PlannerError('Choose real start and end dates.')`; `end` before `start` throws `PlannerError('The end date must be on or after the start date.')`. It appends `{ id, name, goal, start, end, finished: false, updatedAt }` to `plans`. Checks run in that order.
- **finish-plan**: sets the plan's `finished: true` with `updatedAt`, and sets `focusId: null` (with `updatedAt`) on its live tasks that are not done, so they go back to being ordinary tasks. Done tasks keep their `focusId`, and so do tasks marked `deleted: true`: return those task objects unchanged. Example: in a plan with an open task, a done task and a deleted open task, only the open task's `focusId` becomes null. A missing plan id returns the same data object.
- **current-plan**: the first live plan that is not finished and whose `start` is on or before `today`, or else the first live plan not finished, or null.
- **open-plans**: `openPlans` returns every live plan that is not finished, sorted by `start` (earliest first); plans with the same `start` keep their order in the file. Example: plans starting `2027-03-05`, `2027-03-01`, `2027-03-01` (in that file order, ids a, b, c) return b, c, a. Finished or deleted plans are left out; none returns `[]`.
- **running-plans**: `runningPlans` is `openPlans(data)` keeping only the plans whose `start` is on or before `today` (#336 (Planner: the running Focus plan at the top of the side panel)).
- **days-left**: `daysLeft` counts whole days from `today` to `plan.end`, as `Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(ty, tm - 1, td)) / 86_400_000)` from the two dates' year, month and day: below 0 gives `Past its end date`, 0 gives `Ends today`, 1 gives `1 day left`, and any other number `n + ' days left'`. Example: today `2027-03-02` and end `2027-03-14` give `12 days left`.
- **progress**: counts the plan's live tasks: `total` is all of them, `done` the done ones.
- **never-mutates**: no function changes its input.

## Out of scope
Adding tasks to a plan (editing a task's `focusId` does that), velocity, charts.
