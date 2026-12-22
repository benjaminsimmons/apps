# planner actions.ts

**File:** `src/planner/actions.ts`
**Tests:** `tests/planner-actions.test.ts`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/taskActions.ts`, `src/planner/listActions.ts`, `src/planner/planActions.ts`, `src/planner/dataActions.ts`, `src/planner/fieldActions.ts`, `src/planner/layouts.ts`, `src/planner/searchActions.ts`, `src/planner/editTimes.ts`, `src/planner/proposalActions.ts`, `src/planner/waitingActions.ts`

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
- **edit-wins**: every change passed to `run` goes through `afterEdit(data, change(data, now), now)` first, so an edit to a record dated later than now still wins a merge ("Planner: a record dated later than today always wins a merge").
- **field-actions**: `fieldActions` is included, so `Actions` also extends `FieldActions`.
- **proposal-actions** ("Let Claude propose a change to settings, layouts or saved searches, which you accept in the app"): `proposalActions(run, newId)` is included, so `Actions` also extends `ProposalActions`.
- **waiting** ("Show what Claude is waiting for me to review and approve"): `Actions` includes `WaitingActions`, and `plannerActions` adds `waitingActions(run)`.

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
import { fieldActions, type FieldActions } from './fieldActions.ts'
import { searchActions, type SearchActions } from './searchActions.ts'
import { proposalActions, type ProposalActions } from './proposalActions.ts'
import { waitingActions, type WaitingActions } from './waitingActions.ts'
import { afterEdit } from './editTimes.ts'

export type { View } from './taskActions.ts'

/** Everything the pages can do to the data. */
export interface Actions extends TaskActions, ListActions, PlanActions, DataActions, FieldActions, SearchActions, ProposalActions, WaitingActions {}

export function plannerActions(runChange: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): Actions {
  // An edit always beats the version it changed, even one dated later than now (editTimes.ts).
  const run = (change: Change, replaceUnreadable?: boolean): boolean => runChange((data, now) => afterEdit(data, change(data, now), now), replaceUnreadable)
  return { ...taskActions(run, newId), ...listActions(run, newId), ...planActions(run, newId), ...dataActions(run, newId), ...fieldActions(run, newId), ...searchActions(run), ...proposalActions(run, newId), ...waitingActions(run) }
}
```
