# planner planActions.ts

**File:** `src/planner/planActions.ts`
**Tests:** `tests/planner-planActions.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/usePlanner.ts`, `src/planner/focus.ts`, `src/planner/viewSettings.ts`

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
- **extras-actions**: `addArea(d, name, newId(), now)`, `deleteArea`, `addPlan(d, name, goal, start, end, newId(), now)`, `finishPlan`, `extras` (which is `stampSettings(d, setExtras(d, on), now)`), `moveButtons` (which is `stampSettings(d, setMoveButtons(d, on), now)`) and `areaArchived` (which is `setAreaArchived(d, areaId, on, now)`). The settings functions come from `./viewSettings.ts`, the others from `./focus.ts`.
- **plan-dates**: `planDates` is `setPlanDates(d, planId, start, end, now)`.

## Out of scope
The rules for each, which are behind `focus.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { setExtras, setMoveButtons, setAreaArchived, addArea, deleteArea, renameArea, orderAreas, addPlan, finishPlan, setPlanDates } from './focus.ts'
=======
import { setAreaArchived, addArea, deleteArea, renameArea, orderAreas, addPlan, finishPlan, setPlanDates } from './focus.ts'
import { setExtras, setMoveButtons, stampSettings } from './viewSettings.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
      return run((data) => setExtras(data, on))
=======
      return run((data, now) => stampSettings(data, setExtras(data, on), now))
>>>>>>> REPLACE
<<<<<<< SEARCH
      return run((data) => setMoveButtons(data, on))
=======
      return run((data, now) => stampSettings(data, setMoveButtons(data, on), now))
>>>>>>> REPLACE
```
