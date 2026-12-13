# shared review.ts

**File:** `src/shared/review.ts`
**Tests:** `tests/shared-review.test.ts`
**Depends on:** `src/shared/records.ts`

## Purpose
The heart of "review and choose": when items arrive from someone else or from an AI, say which are new, which change
something already here, which are the same, and which would be removed; then take only the ones the person ticked.
Every app uses it (#316 (Apps: send items to someone, and let them choose which to import)), and so do AI plan updates
(#324 (Exercise planner: send a plan to an AI to update, and import its answer)).

## Interface
```ts
import type { Rec } from './records.ts'

export type ReviewKind = 'new' | 'changed' | 'same' | 'removed'

export interface ReviewRow<T extends Rec> {
  id: string
  kind: ReviewKind
  /** The arriving record. */
  theirs: T
  /** The live record here with the same id, or null for a new one. */
  mine: T | null
}

/** True when the two records hold the same content, ignoring `updatedAt` and the order of keys. */
export function sameContent(a: Rec, b: Rec): boolean

export function reviewItems<T extends Rec>(mine: T[], theirs: T[]): ReviewRow<T>[]

/** `mine` with the chosen rows taken in. */
export function takeChosen<T extends Rec>(mine: T[], rows: ReviewRow<T>[], chosen: string[], now: Date): T[]
```

## Rules
- **same-content**: `sameContent` compares the two records after dropping `updatedAt`, with object keys sorted at every depth (arrays keep their order). `{ id: 'a', updatedAt: '1', x: { b: 1, a: 2 } }` and `{ x: { a: 2, b: 1 }, updatedAt: '2', id: 'a' }` are the same; `tags: ['a', 'b']` and `tags: ['b', 'a']` are not.
- **live**: a record here is live when `deleted` is not `true`.
- **review-new**: an arriving record that is not deleted, with no live record here of the same id, gives a row `new` with `mine` null.
- **review-changed**: an arriving record that is not deleted, with a live record here of the same id, gives `same` when `sameContent` says so, otherwise `changed`; `mine` is the record here.
- **review-removed**: an arriving record with `deleted: true` and a live record here of the same id gives `removed`. With no live record here it gives no row.
- **review-order**: rows follow the order of `theirs`. When `theirs` has the same id twice, only the first counts.
- **take-new**: a chosen `new` row adds the arriving record to the end of `mine`, with `updatedAt` set to `now.toISOString()` (so it wins when devices merge), in the order of `rows`. If a deleted record with that id is here, it is replaced in place instead.
- **take-changed**: a chosen `changed` row replaces the record here, in place, with the arriving record and `updatedAt` `now.toISOString()`.
- **take-removed**: a chosen `removed` row replaces the record here, in place, with a copy of it with `deleted: true` and `updatedAt` `now.toISOString()`.
- **take-rest**: `same` rows, rows whose id is not in `chosen`, and ids in `chosen` with no row change nothing. Records here that no row touches stay as they are, in order. `mine` itself is not changed.

## Shape
```ts
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted)
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(value).sort()) out[key] = sorted((value as Record<string, unknown>)[key])
    return out
  }
  return value
}

function withoutStamp(record: Rec): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...record }
  delete copy.updatedAt
  return copy
}

export function sameContent(a: Rec, b: Rec): boolean {
  return JSON.stringify(sorted(withoutStamp(a))) === JSON.stringify(sorted(withoutStamp(b)))
}
```

Write exactly these two helpers; never destructure a field you do not use (no `_`, `_a` or `_b` variables), as lint and the compiler refuse them.

## Out of scope
Showing the rows (each app's review screen does that), reading files, records inside records (a plan's items travel with the plan).
