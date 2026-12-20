# planner listActions.ts

**File:** `src/planner/listActions.ts`
**Tests:** `tests/planner-listActions.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/usePlanner.ts`, `src/planner/lists.ts`, `src/planner/layouts.ts`, `src/planner/viewSettings.ts`

## Purpose
The actions on lists and task layouts, for Planner's pages.

## Interface
```ts
export interface ListActions {
  addList(name: string): boolean
  renameList(listId: string, name: string): boolean
  deleteList(listId: string): boolean
  listArea(listId: string, areaId: string | null): boolean
  /** Saves a new order for the lists, as a drag in the side panel leaves it. */
  orderLists(ids: string[]): boolean
  listSort(listId: string, sort: ListSort | null): boolean
  addLayout(name: string): boolean
  editLayout(layoutId: string, changes: { name?: string; fields?: LayoutField[] }): boolean
  deleteLayout(layoutId: string): boolean
  setListLayout(listId: string, layoutId: string | null): boolean
}
export function listActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): ListActions
```

## Rules
- **one-run**: every action calls `run` exactly once, with a change function, and returns what `run` returns. Ids for new records come from `newId()`, called inside the change function.
- **list-actions**: `addList(d, name, newId(), now)`, `renameList`, `deleteList`, and `listArea` (which is `setListArea`).
- **layout-actions**: `addLayout` is `addLayout(d, name, newId())`, `editLayout` is `editLayout(d, layoutId, changes)`, `deleteLayout` is `deleteLayout(d, layoutId, now)` and `setListLayout` is `setListLayout(d, listId, layoutId, now)`, all from `layouts.ts`. The first three go through `stampSettings(d, …, now)` from `viewSettings.ts`, so the settings record when they changed (Planner: named task screen layouts you can switch).
- **list-sort**: `listSort` is `setListSort(d, listId, sort, now)` from `lists.ts`.

## Out of scope
Tasks, which are in `taskActions.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { addLayout, editLayout, deleteLayout, setListLayout } from './layouts.ts'

=======
import { addLayout, editLayout, deleteLayout, setListLayout } from './layouts.ts'
import { stampSettings } from './viewSettings.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
      return run((data) => addLayout(data, name, newId()))
=======
      return run((data, now) => stampSettings(data, addLayout(data, name, newId()), now))
>>>>>>> REPLACE
<<<<<<< SEARCH
      return run((data) => editLayout(data, layoutId, changes))
=======
      return run((data, now) => stampSettings(data, editLayout(data, layoutId, changes), now))
>>>>>>> REPLACE
<<<<<<< SEARCH
      return run((data, now) => deleteLayout(data, layoutId, now))
=======
      return run((data, now) => stampSettings(data, deleteLayout(data, layoutId, now), now))
>>>>>>> REPLACE
```
