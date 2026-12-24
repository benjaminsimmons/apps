# planner sprintPick.ts

**File:** `src/planner/sprintPick.ts`
**Tests:** `tests/planner-sprintPick.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/planViews.ts`, `src/planner/query.ts`, `src/planner/estimates.ts`, `src/shared/records.ts`

## Purpose
Plan a sprint with taps only ("Sprint planning mode for iphone"): the tasks of the plan's saved search, sorted into Not decided, In plan and Not in plan, and the moves between them. Pure.

## Interface
As in the exact code below.

## Rules
- **filters**: In plan is every open task whose `focusId` is the plan; Not in plan, the open tasks in the plan's `leftOut` and not in it; Not decided, the open tasks the plan's saved search (`searchId`) finds that are neither. No search chosen: nothing to decide.
- **other-plan**: a row names the other open plan a task is in; In plan moves it here.
- **decide**: In plan sets `focusId`; Not in plan clears it and adds the id to `leftOut`; Not decided does neither. Each record changed is touched, so it wins a merge.
- **search**: `chooseSearch` keeps the saved search on the plan (`searchId`, null for none), touching the plan.
- **size-line**: "In plan: N tasks", then each size with a task, such as "M 1".
- **last-plan**: `rememberPlan(planId, storage)` keeps the plan shown under `planner-sprint-pick-plan`, on this device only; `lastPlanId(data, storage)` is that plan while it is open, else the open plan with the latest start, else null ("Planner: the sprint menu's Plan a sprint link opens the plan you were last on").

## Out of scope
Writing Planner files other than through the actions.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  return planOf(data, planId)?.searchId ?? null
}
=======
  return planOf(data, planId)?.searchId ?? null
}

/** Where this device keeps the plan the Plan a sprint page last showed ("Planner: the sprint menu's Plan a sprint link
 * opens the plan you were last on"): a choice for this device only, like sprint planning mode, never in the file. */
export const LAST_PLAN_SLOT = 'planner-sprint-pick-plan'

type Store = Pick<Storage, 'getItem' | 'setItem'>

/** Remembers the plan the page shows. */
export function rememberPlan(planId: string, storage: Store): void {
  storage.setItem(LAST_PLAN_SLOT, planId)
}

/** The plan the sprint menu's link opens: the one last shown, while it is still open; otherwise the open plan with the
 * latest start; null with no open plan. */
export function lastPlanId(data: PlannerData, storage: Store): string | null {
  const plans = openPlans(data)
  const last = storage.getItem(LAST_PLAN_SLOT)
  if (plans.some((p) => p.id === last)) return last
  return plans.reduce<FocusPlan | null>((latest, p) => (latest === null || p.start > latest.start ? p : latest), null)?.id ?? null
}
>>>>>>> REPLACE
```
