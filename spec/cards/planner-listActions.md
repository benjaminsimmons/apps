# planner listActions.ts

**File:** `src/planner/listActions.ts`
**Tests:** `tests/planner-listActions.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/usePlanner.ts`, `src/planner/lists.ts`, `src/planner/layouts.ts`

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
- **layout-actions**: `addLayout` is `addLayout(d, name, newId())`, `editLayout` is `editLayout(d, layoutId, changes)`, `deleteLayout` is `deleteLayout(d, layoutId, now)` and `setListLayout` is `setListLayout(d, listId, layoutId, now)`, all from `layouts.ts` (Planner: named task screen layouts you can switch).
- **list-sort**: `listSort` is `setListSort(d, listId, sort, now)` from `lists.ts`.

## Out of scope
Tasks, which are in `taskActions.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { LayoutField, ListSort } from './types.ts'
import type { Change } from './usePlanner.ts'
import { addList, deleteList, renameList, setListArea, setListSort, orderLists } from './lists.ts'
import { addLayout, editLayout, deleteLayout, setListLayout } from './layouts.ts'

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

/** The actions on lists and task layouts. Each runs one change and says whether it was made. */
export function listActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): ListActions {
  return {
    addList(name) {
      return run((data, now) => addList(data, name, newId(), now))
    },

    renameList(listId, name) {
      return run((data, now) => renameList(data, listId, name, now))
    },

    deleteList(listId) {
      return run((data, now) => deleteList(data, listId, now))
    },

    listArea(listId, areaId) {
      return run((data, now) => setListArea(data, listId, areaId, now))
    },

    orderLists(ids) {
      return run((data, now) => orderLists(data, ids, now))
    },

    listSort(listId, sort) {
      return run((data, now) => setListSort(data, listId, sort, now))
    },

    addLayout(name) {
      return run((data) => addLayout(data, name, newId()))
    },

    editLayout(layoutId, changes) {
      return run((data) => editLayout(data, layoutId, changes))
    },

    deleteLayout(layoutId) {
      return run((data, now) => deleteLayout(data, layoutId, now))
    },

    setListLayout(listId, layoutId) {
      return run((data, now) => setListLayout(data, listId, layoutId, now))
    },
  }
}
```
