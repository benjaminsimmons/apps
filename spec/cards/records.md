# records.ts

**File:** `src/shared/records.ts`
**Tests:** `tests/records.test.ts`
**Depends on:** none

## Purpose
Every saved record carries an id and the time it last changed, so two copies of the same data
(for example one on a phone and one on a laptop) can be merged without losing changes.

## Interface
```ts
/** A saved record. `updatedAt` is an ISO 8601 time from `Date.toISOString()`. `deleted` marks a removed record. */
export interface Rec {
  id: string
  updatedAt: string
  deleted?: boolean
}

export function touch<T extends Rec>(record: T, now: Date): T
export function mergeRecords<T extends Rec>(mine: T[], theirs: T[]): T[]
export function live<T extends Rec>(records: T[]): T[]
```

## Rules
- **touch-copies**: `touch(r, now)` returns a new object with every field of `r` and `updatedAt` set to `now.toISOString()`. It does not change `r`.
- **merge-keeps-both**: a record whose id is only in `mine` or only in `theirs` is kept.
- **merge-newer-wins**: when both lists have the same id, the one with the later `updatedAt` is kept (compare the strings; ISO times sort as text). When they are equal, the one from `mine` is kept.
- **merge-keeps-deleted**: a record with `deleted: true` is merged like any other, so a deletion made later wins over an older edit, and an edit made later wins over an older deletion.
- **merge-order**: the result lists the records in `mine`'s order first (each id once), then the records only in `theirs`, in `theirs`' order.
- **live-hides-deleted**: `live(records)` returns the records without `deleted: true`, in the same order.

## Out of scope
Merging individual fields of a record; clocks that disagree between devices.
