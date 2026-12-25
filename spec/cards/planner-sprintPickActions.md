# planner sprintPickActions.ts

**File:** `src/planner/sprintPickActions.ts`
**Tests:** `tests/planner-SprintPickPage.test.tsx`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/sprintPick.ts`

## Purpose
The Plan a sprint page's two actions ("Sprint planning mode for iphone"), each saving at once.

## Interface
As in the exact code below.

## Rules
- **pick-task**: `pickTask(planId, taskId, to)` runs `decide`.
- **pick-search**: `pickSearch(planId, searchId)` runs `chooseSearch`.

## Out of scope
Writing Planner files other than through the actions.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Change } from './usePlanner.ts'
import { chooseSearch, decide, type PickFilter } from './sprintPick.ts'

/** The Plan a sprint page's actions ("Sprint planning mode for iphone"). Each saves at once and says whether it did. */
export interface SprintPickActions {
  /** Moves the task to Not decided, In plan or Not in plan of the plan. */
  pickTask(planId: string, taskId: string, to: PickFilter): boolean
  /** Chooses the saved search the plan picks from; null for none. */
  pickSearch(planId: string, searchId: string | null): boolean
}

export function sprintPickActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): SprintPickActions {
  return {
    pickTask(planId, taskId, to) {
      return run((data, now) => decide(data, planId, taskId, to, now))
    },
    pickSearch(planId, searchId) {
      return run((data, now) => chooseSearch(data, planId, searchId, now))
    },
  }
}
```
