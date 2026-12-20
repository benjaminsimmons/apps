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
```

## Rules
- **add-plan**: checks the name with `checkName(name, 'Focus plan', names of live plans)`. The goal is trimmed; longer than `MAX_GOAL` throws `PlannerError('Goals can be at most 300 characters.')`. `start` and `end` must both pass `isValidDate`, or it throws `PlannerError('Choose real start and end dates.')`; `end` before `start` throws `PlannerError('The end date must be on or after the start date.')`. It appends `{ id, name, goal, start, end, finished: false, updatedAt }` to `plans`. Checks run in that order.
- **plan-dates** ("Allow focus plan dates to be edited"): `start` and `end` must both pass `isValidDate`, or it throws `PlannerError('Choose real start and end dates.')`; `end` before `start` throws `PlannerError('The end date must be on or after the start date.')`, exactly as `addPlan` checks them. It returns new data with that plan's `start` and `end` set and `updatedAt: now.toISOString()`; its tasks are not touched. A missing or deleted plan id returns the same data object.
- **finish-plan**: sets the plan's `finished: true` with `updatedAt`, and sets `focusId: null` (with `updatedAt`) on its live tasks that are not done, so they go back to being ordinary tasks. Done tasks keep their `focusId`, and so do tasks marked `deleted: true`: return those task objects unchanged. Example: in a plan with an open task, a done task and a deleted open task, only the open task's `focusId` becomes null. A missing plan id returns the same data object.
- **never-mutates**: no function changes its input.

## Out of scope
Which plans are open or running, which is in `planViews.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { DateString, FocusPlan, PlannerData } from './types.ts'
import { PlannerError, checkName } from './lists.ts'
import { isValidDate } from './dates.ts'
import { live } from '../shared/records.ts'

export const MAX_GOAL = 300

export function addPlan(data: PlannerData, name: string, goal: string, start: DateString, end: DateString, id: string, now: Date): PlannerData {
  const planNames = live(data.plans).map(plan => plan.name)
  const checkedName = checkName(name, 'Focus plan', planNames)

  const trimmedGoal = goal.trim()
  if (trimmedGoal.length > MAX_GOAL) {
    throw new PlannerError('Goals can be at most 300 characters.')
  }

  if (!isValidDate(start) || !isValidDate(end)) {
    throw new PlannerError('Choose real start and end dates.')
  }

  if (end < start) {
    throw new PlannerError('The end date must be on or after the start date.')
  }

  const newPlan: FocusPlan = {
    id,
    name: checkedName,
    goal: trimmedGoal,
    start,
    end,
    finished: false,
    updatedAt: now.toISOString(),
  }

  return {
    ...data,
    plans: [...data.plans, newPlan],
  }
}

export function finishPlan(data: PlannerData, planId: string, now: Date): PlannerData {
  const planIndex = data.plans.findIndex(p => p.id === planId)
  if (planIndex === -1) return data

  const updatedPlans = [...data.plans]
  updatedPlans[planIndex] = {
    ...updatedPlans[planIndex],
    finished: true,
    updatedAt: now.toISOString(),
  }

  const updatedTasks = data.tasks.map(task => {
    if (task.focusId === planId && !task.done && !task.deleted) {
      return {
        ...task,
        focusId: null,
        updatedAt: now.toISOString(),
      }
    }
    return task
  })

  return {
    ...data,
    plans: updatedPlans,
    tasks: updatedTasks,
  }
}

export function setPlanDates(data: PlannerData, planId: string, start: DateString, end: DateString, now: Date): PlannerData {
  const planIndex = data.plans.findIndex(p => p.id === planId)
  if (planIndex === -1) return data

  if (!isValidDate(start) || !isValidDate(end)) {
    throw new PlannerError('Choose real start and end dates.')
  }

  if (end < start) {
    throw new PlannerError('The end date must be on or after the start date.')
  }

  const updatedPlans = [...data.plans]
  updatedPlans[planIndex] = {
    ...updatedPlans[planIndex],
    start,
    end,
    updatedAt: now.toISOString(),
  }

  return {
    ...data,
    plans: updatedPlans,
  }
}
```
