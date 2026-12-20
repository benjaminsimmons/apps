# planner planActions.ts

**File:** `src/planner/planActions.ts`
**Tests:** `tests/planner-planActions.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/usePlanner.ts`, `src/planner/focus.ts`

## Purpose
The actions on areas, Focus plans and settings, for Planner's pages.

## Interface
```ts
export interface PlanActions {
  addArea(name: string): boolean
  deleteArea(areaId: string): boolean
  renameArea(areaId: string, name: string): boolean
  orderAreas(ids: string[]): boolean
  areaArchived(areaId: string, on: boolean): boolean
  addPlan(name: string, goal: string, start: DateString, end: DateString): boolean
  finishPlan(planId: string): boolean
  planDates(planId: string, start: DateString, end: DateString): boolean
  extras(on: boolean): boolean
  moveButtons(on: boolean): boolean
}
export function planActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): PlanActions
```

## Rules
- **one-run**: every action calls `run` exactly once, with a change function, and returns what `run` returns. Ids for new records come from `newId()`, called inside the change function.
- **extras-actions**: `addArea(d, name, newId(), now)`, `deleteArea`, `addPlan(d, name, goal, start, end, newId(), now)`, `finishPlan`, `extras` (which is `setExtras(d, on)`), `moveButtons` (which is `setMoveButtons(d, on)`) and `areaArchived` (which is `setAreaArchived(d, areaId, on, now)`). Both are imported from `./focus.ts` with `setExtras`.
- **plan-dates**: `planDates` is `setPlanDates(d, planId, start, end, now)`.

## Out of scope
The rules for each, which are behind `focus.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { DateString } from './types.ts'
import type { Change } from './usePlanner.ts'
import { setExtras, setMoveButtons, setAreaArchived, addArea, deleteArea, renameArea, orderAreas, addPlan, finishPlan, setPlanDates } from './focus.ts'

export interface PlanActions {
  addArea(name: string): boolean
  deleteArea(areaId: string): boolean
  renameArea(areaId: string, name: string): boolean
  orderAreas(ids: string[]): boolean
  areaArchived(areaId: string, on: boolean): boolean
  addPlan(name: string, goal: string, start: DateString, end: DateString): boolean
  finishPlan(planId: string): boolean
  planDates(planId: string, start: DateString, end: DateString): boolean
  extras(on: boolean): boolean
  moveButtons(on: boolean): boolean
}

/** The actions on areas, Focus plans and settings. Each runs one change and says whether it was made. */
export function planActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): PlanActions {
  return {
    addArea(name) {
      return run((data, now) => addArea(data, name, newId(), now))
    },

    deleteArea(areaId) {
      return run((data, now) => deleteArea(data, areaId, now))
    },

    renameArea(areaId, name) {
      return run((data, now) => renameArea(data, areaId, name, now))
    },

    orderAreas(ids) {
      return run((data, now) => orderAreas(data, ids, now))
    },

    areaArchived(areaId, on) {
      return run((data, now) => setAreaArchived(data, areaId, on, now))
    },

    addPlan(name, goal, start, end) {
      return run((data, now) => addPlan(data, name, goal, start, end, newId(), now))
    },

    finishPlan(planId) {
      return run((data, now) => finishPlan(data, planId, now))
    },

    planDates(planId, start, end) {
      return run((data, now) => setPlanDates(data, planId, start, end, now))
    },

    extras(on) {
      return run((data) => setExtras(data, on))
    },

    moveButtons(on) {
      return run((data) => setMoveButtons(data, on))
    },
  }
}
```
