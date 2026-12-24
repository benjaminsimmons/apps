# planner actions.ts

**File:** `src/planner/actions.ts`
**Tests:** `tests/planner-actions.test.ts`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/taskActions.ts`, `src/planner/listActions.ts`, `src/planner/planActions.ts`, `src/planner/dataActions.ts`, `src/planner/fieldActions.ts`, `src/planner/layouts.ts`, `src/planner/searchActions.ts`, `src/planner/editTimes.ts`, `src/planner/proposalActions.ts`, `src/planner/waitingActions.ts`, `src/planner/imageActions.ts`, `src/planner/workActions.ts`, `src/planner/agentActions.ts`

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
- **images** ("Planner: show Claude's screenshots on a task"): `Actions` also extends `ImageActions`, and the actions include `...imageActions(run, newId)` from `./imageActions.ts`, after the waiting actions.

- **work** ("Planner: documents in rounds, each approval tied to the exact text"): `Actions` also extends `WorkActions`, and the actions include `...workActions(run)` from `./workActions.ts`, after the image actions.
- **agent-actions** ("Planner: an Agents page with who does each role, and a Claude running low switch"): the actions include `...agentActions(run)` from `./agentActions.ts`, and `Actions` extends `AgentActions`.
- **sprint-pick**: Planner's actions include the Plan a sprint page's (`sprintPickActions`) ("Sprint planning mode for iphone").

## Out of scope
Saving, error messages (the hook does both), anything shown on screen.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { agentActions, type AgentActions } from './agentActions.ts'
import { afterEdit } from './editTimes.ts'
=======
import { agentActions, type AgentActions } from './agentActions.ts'
import { sprintPickActions, type SprintPickActions } from './sprintPickActions.ts'
import { afterEdit } from './editTimes.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
export interface Actions extends TaskActions, ListActions, PlanActions, DataActions, FieldActions, SearchActions, ProposalActions, WaitingActions, ImageActions, WorkActions, AgentActions {}
=======
export interface Actions extends TaskActions, ListActions, PlanActions, DataActions, FieldActions, SearchActions, ProposalActions, WaitingActions, ImageActions, WorkActions, AgentActions, SprintPickActions {}
>>>>>>> REPLACE
<<<<<<< SEARCH
  return { ...taskActions(run, newId), ...listActions(run, newId), ...planActions(run, newId), ...dataActions(run, newId), ...fieldActions(run, newId), ...searchActions(run), ...proposalActions(run, newId), ...waitingActions(run), ...imageActions(run, newId), ...workActions(run), ...agentActions(run) }
=======
  return { ...taskActions(run, newId), ...listActions(run, newId), ...planActions(run, newId), ...dataActions(run, newId), ...fieldActions(run, newId), ...searchActions(run), ...proposalActions(run, newId), ...waitingActions(run), ...imageActions(run, newId), ...workActions(run), ...agentActions(run), ...sprintPickActions(run) }
>>>>>>> REPLACE
```
