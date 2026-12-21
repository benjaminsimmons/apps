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
- **plan-details** ("Allow edits of focus plans eg rename"): `setPlanDetails(data, planId, name, goal, now)` checks the name with `checkName(name, 'Focus plan', names of the other live plans)` and the goal as `addPlan` does, then sets that plan's `name`, `goal` and `updatedAt`. A missing or deleted plan id returns the same data object.
- **reopen-plan**: `reopenPlan(data, planId, now)` sets `finished: false` with `updatedAt`. Tasks are not touched, so tasks that left the plan when it finished stay out of it. A missing or deleted plan id returns the same data object.
- **never-mutates**: no function changes its input.

## Out of scope
Which plans are open or running, which is in `planViews.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
    plans: updatedPlans,
  }
}
=======
    plans: updatedPlans,
  }
}

/** Renames a plan and changes its goal, with the same checks as a new plan. */
export function setPlanDetails(data: PlannerData, planId: string, name: string, goal: string, now: Date): PlannerData {
  const plan = data.plans.find(p => p.id === planId)
  if (!plan || plan.deleted) return data

  const otherNames = live(data.plans).filter(p => p.id !== planId).map(p => p.name)
  const checkedName = checkName(name, 'Focus plan', otherNames)

  const trimmedGoal = goal.trim()
  if (trimmedGoal.length > MAX_GOAL) {
    throw new PlannerError('Goals can be at most 300 characters.')
  }

  return {
    ...data,
    plans: data.plans.map(p => p.id === planId ? { ...p, name: checkedName, goal: trimmedGoal, updatedAt: now.toISOString() } : p),
  }
}

/** Opens a finished plan again. Tasks that left it when it finished stay out of it. */
export function reopenPlan(data: PlannerData, planId: string, now: Date): PlannerData {
  const plan = data.plans.find(p => p.id === planId)
  if (!plan || plan.deleted) return data

  return {
    ...data,
    plans: data.plans.map(p => p.id === planId ? { ...p, finished: false, updatedAt: now.toISOString() } : p),
  }
}
>>>>>>> REPLACE
```
