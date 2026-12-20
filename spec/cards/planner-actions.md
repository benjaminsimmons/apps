# planner actions.ts

**File:** `src/planner/actions.ts`
**Tests:** `tests/planner-actions.test.ts`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/taskActions.ts`, `src/planner/listActions.ts`, `src/planner/planActions.ts`, `src/planner/dataActions.ts`

## Purpose
Every button and form in the Planner screens calls one of these. Each action passes one change to `run`
(from the `usePlanner` hook), which applies it, shows any error message, and saves.

## Interface
```ts
export interface Actions extends TaskActions, ListActions, PlanActions, DataActions {}

export function plannerActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): Actions {
  return { ...taskActions(run, newId), ...listActions(run, newId), ...planActions(run, newId), ...dataActions(run, newId) }
}
export function plannerActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): Actions
export type { View } from './taskActions.ts'
```

## Rules
- **together**: `Actions` is the four groups together, and `plannerActions` gives every action of each.
- **one-run**: every action calls `run` exactly once, with a change function, and returns what `run` returns. Ids for new records come from `newId()`, called inside the change function.

## Out of scope
Saving, error messages (the hook does both), anything shown on screen.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Change } from './usePlanner.ts'
import { taskActions, type TaskActions } from './taskActions.ts'
import { listActions, type ListActions } from './listActions.ts'
import { planActions, type PlanActions } from './planActions.ts'
import { dataActions, type DataActions } from './dataActions.ts'

export type { View } from './taskActions.ts'

/** Everything the pages can do to the data. */
export interface Actions extends TaskActions, ListActions, PlanActions, DataActions {}

export function plannerActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): Actions {
  return { ...taskActions(run, newId), ...listActions(run, newId), ...planActions(run, newId), ...dataActions(run, newId) }
}
```
