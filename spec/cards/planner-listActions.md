# planner listActions.ts

**File:** `src/planner/listActions.ts`
**Tests:** `tests/planner-listActions.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/usePlanner.ts`, `src/planner/lists.ts`, `src/planner/layouts.ts`, `src/planner/viewSettings.ts`, `src/planner/listCopy.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/usePlanner.ts`, `src/planner/lists.ts`, `src/planner/layouts.ts`, `src/planner/viewSettings.ts`, `src/planner/listColours.ts`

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
  listSort(listId: string, sort: ListSort | null, reverse?: boolean): boolean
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
- **list-sort**: `listSort` is `setListSort(d, listId, sort, now, reverse)` from `lists.ts`; `reverse` runs the sort the other way ("Increase sorting options on all list by various sort orders").

- **duplicate-list** ("Planner: duplicate a list"): `duplicateList(listId)` makes the copy's id with `newId()` before `run`, runs `duplicateList(d, listId, id, newId, now)` from `listCopy.ts`, and gives the id only when the run worked and the data changed; otherwise null.
- **list-colour** ("Planner: a colour theme for each list"): `listColour(listId, colour)` is `setListColour(d, listId, colour, now)` from `listColours.ts`.
## Out of scope
Tasks, which are in `taskActions.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { LayoutField, ListSort } from './types.ts'
=======
import type { LayoutField, ListColour, ListSort } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { duplicateList } from './listCopy.ts'

=======
import { duplicateList } from './listCopy.ts'
import { setListColour } from './listColours.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  listArea(listId: string, areaId: string | null): boolean
  /** Saves a new order for the lists, as a drag in the side panel leaves it. */
=======
  listArea(listId: string, areaId: string | null): boolean
  /** Gives a list a colour, or takes it off with null. */
  listColour(listId: string, colour: ListColour | null): boolean
  /** Saves a new order for the lists, as a drag in the side panel leaves it. */
>>>>>>> REPLACE
<<<<<<< SEARCH

    orderLists(ids) {
=======

    listColour(listId, colour) {
      return run((data, now) => setListColour(data, listId, colour, now))
    },

    orderLists(ids) {
>>>>>>> REPLACE
```
