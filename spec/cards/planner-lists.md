# planner lists.ts

**File:** `src/planner/lists.ts`
**Tests:** `tests/planner-lists.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/shared/records.ts`

## Purpose
Starting data, and every change a user can make to their lists, as pure functions that return new data.
Deleting marks a record `deleted: true` (it is not removed), so the deletion also reaches the user's other devices when copies are merged.

## Interface
```ts
import type { PlannerData } from './types.ts'

export const MAX_NAME = 60

/** Thrown when a user's input is not allowed; `message` is shown to the user as written. */
export class PlannerError extends Error {}

export const emptyData: (now: Date) => PlannerData
export function checkName(name: string, kind: string, taken: string[]): string
export function addList(data: PlannerData, name: string, id: string, now: Date): PlannerData
export function renameList(data: PlannerData, listId: string, name: string, now: Date): PlannerData
export function deleteList(data: PlannerData, listId: string, now: Date): PlannerData
export function setListArea(data: PlannerData, listId: string, areaId: string | null, now: Date): PlannerData
export function setListSort(data: PlannerData, listId: string, sort: ListSort | null, now: Date, reverse = false): PlannerData
export function setListSort(data: PlannerData, listId: string, sort: ListSort | null, now: Date): PlannerData {
  if (!live(data.lists).some((l) => l.id === listId)) return data
  return { ...data, lists: data.lists.map((l) => (l.id === listId ? { ...l, sort, updatedAt: now.toISOString() } : l)) }
}

export function orderLists(data: PlannerData, listIds: string[], now: Date): PlannerData
export function moveList(data: PlannerData, listId: string, direction: 'up' | 'down', now: Date): PlannerData
```

## Rules
- **empty-data**: `emptyData(now)` is `{ version: 1, lists: [one list], tasks: [], areas: [], plans: [], settings: { extras: false } }`. The one list has id `'tasks'`, name `'Tasks'`, `areaId: null` and `updatedAt: new Date(0).toISOString()`: it counts as never changed, so merging an empty Planner into a file never replaces that file's own first list. `now` is accepted and not used, because every caller passes the time.
- **check-name**: `checkName(name, kind, taken)` returns the trimmed name. Blank throws `PlannerError('Give the ' + kind + ' a name.')`. Longer than `MAX_NAME` throws `PlannerError(kind` with its first letter in capitals `+ ' names can be at most 60 characters.')`. A name in `taken`, ignoring case, throws `PlannerError('You already have ' + article + ' ' + kind + ' called "' + the taken name as written in taken + '".')`, where article is `'an'` when `kind` starts with a, e, i, o or u, and `'a'` otherwise. Examples: kind `'list'` gives `'Give the list a name.'`, `'List names can be at most 60 characters.'`, `'You already have a list called "Shopping".'`; kind `'area'` gives `'You already have an area called "Home".'`. Checks run in that order.
- **never-mutates**: no function changes its input. Each returns new objects for what changed and may reuse the rest.
- **unknown-id-no-op**: a list id that does not exist, or is deleted, returns the same data object (`===`).
- **touch-changed**: every record a function changes gets `updatedAt` set to `now.toISOString()`; records it does not change keep theirs.
- **add-list**: `addList` checks the name with kind `'list'` against the names of lists not deleted, and adds `{ id, name, areaId: null, updatedAt }` at the end of `lists`.
- **rename-list**: checks the name with kind `'list'` against the other lists not deleted (so a change of case alone is allowed) and changes only the name.
- **delete-list**: marks the list and every task in it `deleted: true`. Deleting the only list not deleted throws `PlannerError('Keep at least one list.')`.
- **order-lists**: `orderLists` puts the live lists in a new order, which is saved on each list as `rank`, so a reorder made by Claude or on another device is an ordinary change that merging picks up (#337 (Planner: a stored list order that Claude can set and the open app picks up)). The lists named in `listIds` come first, in that order, then every other live list in its current order (`liveLists` from `views.ts`); every live list then gets `rank` equal to its place (1 first), and only a list whose `rank` changes gets `updatedAt: now.toISOString()`. An id that is not a live list throws `PlannerError('That list no longer exists.')`; an id named twice throws `PlannerError('Name each list once.')`. Deleted lists are left unchanged. Example: live lists A, B, C and `orderLists(d, ['C'], now)` give C 1, A 2, B 3.
- **move-list**: `moveList` moves a live list one place up or down in `liveLists` order, by calling `orderLists` with the swapped order. A missing or deleted list, or a move past either end, returns the same data object.
- **list-area**: `setListArea` sets the list's `areaId`.
- **list-sort-reverse** ("Increase sorting options on all list by various sort orders"): `setListSort` takes `reverse` (default false) and keeps `sortReverse: true` only with a sort and `reverse`; otherwise the list has no `sortReverse` at all.
- **list-sort** ("Planner: sort a list by due date, importance, title or date added"): `setListSort` saves how a list is sorted; a missing or deleted list returns the same data object. Make exactly these 2 edits to the current file and change nothing else in it. The edits that other rules name are already in the file.
  Replace exactly
  ```tsx
import type { PlannerData, PlannerList } from './types.ts'
  ```
  with exactly
  ```tsx
import type { ListSort, PlannerData, PlannerList } from './types.ts'
  ```
  Then replace exactly
  ```tsx
export function orderLists(
  ```
  with exactly
  ```tsx
export function setListSort(data: PlannerData, listId: string, sort: ListSort | null, now: Date): PlannerData {
  if (!live(data.lists).some((l) => l.id === listId)) return data
  return { ...data, lists: data.lists.map((l) => (l.id === listId ? { ...l, sort, updatedAt: now.toISOString() } : l)) }
}

export function orderLists(
  ```

## Out of scope
Tasks (another file), ordering lists, ids (they are passed in).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
export function setListSort(data: PlannerData, listId: string, sort: ListSort | null, now: Date): PlannerData {
=======
/** Sets how a list is sorted; `reverse` is kept only with a sort. */
export function setListSort(data: PlannerData, listId: string, sort: ListSort | null, now: Date, reverse = false): PlannerData {
>>>>>>> REPLACE
<<<<<<< SEARCH
  return { ...data, lists: data.lists.map((l) => (l.id === listId ? { ...l, sort, updatedAt: now.toISOString() } : l)) }
=======
  const change = (l: PlannerList): PlannerList => {
    const changed: PlannerList = { ...l, sort, sortReverse: true, updatedAt: now.toISOString() }
    if (sort === null || !reverse) delete changed.sortReverse
    return changed
  }
  return { ...data, lists: data.lists.map((l) => (l.id === listId ? change(l) : l)) }
>>>>>>> REPLACE
```
