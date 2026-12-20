# planner focus.ts

**File:** `src/planner/focus.ts`
**Tests:** `tests/planner-focus.test.ts`
**Depends on:** `src/planner/viewSettings.ts`, `src/planner/areas.ts`, `src/planner/areaOrder.ts`, `src/planner/planChanges.ts`, `src/planner/planViews.ts`

## Purpose
The planning extras, used when they are switched on in settings: areas (groups of lists, such as Home and Work)
and Focus plans (a goal, the dates it runs, and the tasks picked for it). Pure functions that return new data.
"Live" means not marked `deleted: true`.

## Interface
```ts
export { setExtras, setMoveButtons } from './viewSettings.ts'
export { addArea, deleteArea, renameArea, setAreaArchived } from './areas.ts'
export { liveAreas, orderAreas } from './areaOrder.ts'
export { addPlan, finishPlan, MAX_GOAL, setPlanDates } from './planChanges.ts'
export { currentPlan, daysLeft, openPlans, planProgress, runningPlans } from './planViews.ts'
```

## Rules
- **one-place**: this file holds no code of its own; it exports the parts again, so the files that use them import from one place.
- **never-mutates**: no function changes its input.

## Out of scope
Adding tasks to a plan (editing a task's `focusId` does that), velocity, charts.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Areas, Focus plans and the two settings that show more: every part, from one place. */
export { setExtras, setMoveButtons } from './viewSettings.ts'
export { addArea, deleteArea, renameArea, setAreaArchived } from './areas.ts'
export { liveAreas, orderAreas } from './areaOrder.ts'
export { addPlan, finishPlan, MAX_GOAL, setPlanDates } from './planChanges.ts'
export { currentPlan, daysLeft, openPlans, planProgress, runningPlans } from './planViews.ts'
```
