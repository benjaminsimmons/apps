# planner planChanges.ts

**File:** `src/planner/planChanges.ts`
**Tests:** `tests/planner-planChanges.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/dates.ts`, `src/shared/records.ts`

## Purpose
Focus plans (a goal, the dates it runs, and the tasks picked for it): adding, finishing and changing the dates.

## Interface
```ts
export const MAX_GOAL = 300
export function addPlan(data: PlannerData, name: string, goal: string, start: DateString, end: DateString, id: string, now: Date): PlannerData
export function finishPlan(data: PlannerData, planId: string, now: Date): PlannerData
export function setPlanDates(data: PlannerData, planId: string, start: DateString, end: DateString, now: Date): PlannerData
export function setPlanDetails(data: PlannerData, planId: string, name: string, goal: string, now: Date): PlannerData
export function reopenPlan(data: PlannerData, planId: string, now: Date): PlannerData
```

## Rules
- **add-plan**: checks the name with `checkName(name, 'Focus plan', names of live plans)`. The goal is trimmed; longer than `MAX_GOAL` throws `PlannerError('Goals can be at most 300 characters.')`. `start` and `end` must both pass `isValidDate`, or it throws `PlannerError('Choose real start and end dates.')`; `end` before `start` throws `PlannerError('The end date must be on or after the start date.')`. It appends `{ id, name, goal, start, end, finished: false, updatedAt }` to `plans`. Checks run in that order.
- **plan-dates** ("Allow focus plan dates to be edited"): `start` and `end` must both pass `isValidDate`, or it throws `PlannerError('Choose real start and end dates.')`; `end` before `start` throws `PlannerError('The end date must be on or after the start date.')`, exactly as `addPlan` checks them. It returns new data with that plan's `start` and `end` set and `updatedAt: now.toISOString()`; its tasks are not touched. A missing or deleted plan id returns the same data object.
- **finish-plan**: sets the plan's `finished: true` with `updatedAt`, and sets `focusId: null` (with `updatedAt`) on its live tasks that are not done, so they go back to being ordinary tasks. Done tasks keep their `focusId`, and so do tasks marked `deleted: true`: return those task objects unchanged. Example: in a plan with an open task, a done task and a deleted open task, only the open task's `focusId` becomes null. A missing plan id returns the same data object.
- **carried** ("Planner: a sprint review page for a Focus plan"): finishing also sets the plan's `carried`: the ids of the tasks that leave it (its live tasks not done), after any string ids it already had in `carried` (a plan finished, reopened and finished again keeps the first list), with no id twice. It is always written, `[]` when no task was open, so a finished plan without it is one finished before Planner kept it. Example: finishing a plan with open task `a` gives `carried: ['a']`; reopening it, adding open task `c`, putting `a` back and finishing again gives `['a', 'c']`.
- **plan-details** ("Allow edits of focus plans eg rename"): `setPlanDetails(data, planId, name, goal, now)` checks the name with `checkName(name, 'Focus plan', names of the other live plans)` and the goal as `addPlan` does, then sets that plan's `name`, `goal` and `updatedAt`. A missing or deleted plan id returns the same data object.
- **reopen-plan**: `reopenPlan(data, planId, now)` sets `finished: false` with `updatedAt`. Tasks are not touched, so tasks that left the plan when it finished stay out of it, and `carried` is kept. A missing or deleted plan id returns the same data object.
- **never-mutates**: no function changes its input.

## Out of scope
Which plans are open or running, which is in `planViews.ts`; what the sprint review shows, which is in `sprintReview.ts`.

## Exact code
Not yet run in a scratch copy: the SEARCH was checked to match the current file exactly once. The runner applies it and runs the checks; if they fail, the old file is put back.

```
<<<<<<< SEARCH
  const updatedPlans = [...data.plans]
  updatedPlans[planIndex] = {
    ...updatedPlans[planIndex],
    finished: true,
=======
  const leaving = data.tasks.filter(task => task.focusId === planId && !task.done && !task.deleted).map(task => task.id)
  const old = data.plans[planIndex].carried
  const before = Array.isArray(old) ? old.filter(id => typeof id === 'string') : []
  const carried = [...before, ...leaving.filter(id => !before.includes(id))]
  const updatedPlans = [...data.plans]
  updatedPlans[planIndex] = {
    ...updatedPlans[planIndex],
    finished: true,
    carried,
>>>>>>> REPLACE
```
