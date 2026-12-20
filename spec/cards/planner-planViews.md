# planner planViews.ts

**File:** `src/planner/planViews.ts`
**Tests:** `tests/planner-planViews.test.ts`
**Depends on:** `src/planner/types.ts`, `src/shared/records.ts`

## Purpose
Which Focus plans are open, running or current, how many days are left and how much is done.

## Interface
```ts
export function currentPlan(data: PlannerData, today: DateString): FocusPlan | null
export function openPlans(data: PlannerData): FocusPlan[]
export function runningPlans(data: PlannerData, today: DateString): FocusPlan[]
export function daysLeft(plan: FocusPlan, today: DateString): string
export function planProgress(data: PlannerData, planId: string): { done: number; total: number }
```

## Rules
- **current-plan**: the first live plan that is not finished and whose `start` is on or before `today`, or else the first live plan not finished, or null.
- **open-plans**: `openPlans` returns every live plan that is not finished, sorted by `start` (earliest first); plans with the same `start` keep their order in the file. Example: plans starting `2027-03-05`, `2027-03-01`, `2027-03-01` (in that file order, ids a, b, c) return b, c, a. Finished or deleted plans are left out; none returns `[]`.
- **running-plans**: `runningPlans` is `openPlans(data)` keeping only the plans whose `start` is on or before `today` (#336 (Planner: the running Focus plan at the top of the side panel)).
- **days-left**: `daysLeft` counts whole days from `today` to `plan.end`, as `Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(ty, tm - 1, td)) / 86_400_000)` from the two dates' year, month and day: below 0 gives `Past its end date`, 0 gives `Ends today`, 1 gives `1 day left`, and any other number `n + ' days left'`. Example: today `2027-03-02` and end `2027-03-14` give `12 days left`.
- **progress**: counts the plan's live tasks: `total` is all of them, `done` the done ones.

## Out of scope
Changing a plan, which is in `planChanges.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { DateString, FocusPlan, PlannerData } from './types.ts'
import { live } from '../shared/records.ts'

export function currentPlan(data: PlannerData, today: DateString): FocusPlan | null {
  const livePlans = live(data.plans)

  // Find the first plan that is not finished and whose start date is on or before today
  const activePlan = livePlans.find(plan => !plan.finished && plan.start <= today)

  if (activePlan) {
    return activePlan
  }

  // If no active plan, find the first non-finished plan
  const firstNonFinished = livePlans.find(plan => !plan.finished)

  return firstNonFinished || null
}

export function openPlans(data: PlannerData): FocusPlan[] {
  return live(data.plans)
    .filter(plan => !plan.finished)
    .sort((a, b) => {
      if (a.start === b.start) return 0
      return a.start < b.start ? -1 : 1
    })
}

export function runningPlans(data: PlannerData, today: DateString): FocusPlan[] {
  return openPlans(data).filter(plan => plan.start <= today)
}

export function daysLeft(plan: FocusPlan, today: DateString): string {
  const [ty, tm, td] = today.split('-').map(Number)
  const [ey, em, ed] = plan.end.split('-').map(Number)

  const diffDays = Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(ty, tm - 1, td)) / 86_400_000)

  if (diffDays < 0) {
    return 'Past its end date'
  }

  if (diffDays === 0) {
    return 'Ends today'
  }

  if (diffDays === 1) {
    return '1 day left'
  }

  return `${diffDays} days left`
}

export function planProgress(data: PlannerData, planId: string): { done: number; total: number } {
  const plan = data.plans.find(p => p.id === planId)
  if (!plan) {
    return { done: 0, total: 0 }
  }

  const tasksInPlan = data.tasks.filter(task => task.focusId === planId)
  const liveTasks = live(tasksInPlan)

  const done = liveTasks.filter(task => task.done).length
  const total = liveTasks.length

  return { done, total }
}
```
