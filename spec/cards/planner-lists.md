# planner lists.ts

**File:** `src/planner/lists.ts`
**Tests:** `tests/planner-lists.test.ts`
**Depends on:** `src/planner/types.ts`, `src/shared/records.ts`

## Purpose
Starting data, and every change a user can make to their lists, as pure functions that return new data.
Deleting marks a record `deleted: true` (it is not removed), so the deletion also reaches the user's other devices when copies are merged.

## Interface
```ts
import type { PlannerData } from './types.ts'

export const MAX_NAME = 60

/** Thrown when a user's input is not allowed; `message` is shown to the user as written. */
export class PlannerError extends Error {}

export function emptyData(now: Date): PlannerData
export function checkName(name: string, kind: string, taken: string[]): string
export function addList(data: PlannerData, name: string, id: string, now: Date): PlannerData
export function renameList(data: PlannerData, listId: string, name: string, now: Date): PlannerData
export function deleteList(data: PlannerData, listId: string, now: Date): PlannerData
export function setListArea(data: PlannerData, listId: string, areaId: string | null, now: Date): PlannerData
```

## Rules
- **empty-data**: `emptyData(now)` is `{ version: 1, lists: [one list], tasks: [], areas: [], plans: [], settings: { extras: false } }`. The one list has id `'tasks'`, name `'Tasks'`, `areaId: null` and `updatedAt: now.toISOString()`.
- **check-name**: `checkName(name, kind, taken)` returns the trimmed name. Blank throws `PlannerError('Give the ' + kind + ' a name.')`. Longer than `MAX_NAME` throws `PlannerError(kind` with its first letter in capitals `+ ' names can be at most 60 characters.')`. A name in `taken`, ignoring case, throws `PlannerError('You already have ' + article + ' ' + kind + ' called "' + the taken name as written in taken + '".')`, where article is `'an'` when `kind` starts with a, e, i, o or u, and `'a'` otherwise. Examples: kind `'list'` gives `'Give the list a name.'`, `'List names can be at most 60 characters.'`, `'You already have a list called "Shopping".'`; kind `'area'` gives `'You already have an area called "Home".'`. Checks run in that order.
- **never-mutates**: no function changes its input. Each returns new objects for what changed and may reuse the rest.
- **unknown-id-no-op**: a list id that does not exist, or is deleted, returns the same data object (`===`).
- **touch-changed**: every record a function changes gets `updatedAt` set to `now.toISOString()`; records it does not change keep theirs.
- **add-list**: `addList` checks the name with kind `'list'` against the names of lists not deleted, and adds `{ id, name, areaId: null, updatedAt }` at the end of `lists`.
- **rename-list**: checks the name with kind `'list'` against the other lists not deleted (so a change of case alone is allowed) and changes only the name.
- **delete-list**: marks the list and every task in it `deleted: true`. Deleting the only list not deleted throws `PlannerError('Keep at least one list.')`.
- **list-area**: `setListArea` sets the list's `areaId`.

## Out of scope
Tasks (another file), ordering lists, ids (they are passed in).
