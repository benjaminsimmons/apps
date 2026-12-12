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
export function byName(a: { name: string }, b: { name: string }): number
```

## Rules
- **touch-copies**: `touch(r, now)` returns a new object with every field of `r` and `updatedAt` set to `now.toISOString()`. It does not change `r`.
- **merge-keeps-both**: a record whose id is only in `mine` or only in `theirs` is kept.
- **merge-newer-wins**: when both lists have the same id, the one with the later `updatedAt` is kept (compare the strings; ISO times sort as text). When they are equal, the one from `mine` is kept.
- **merge-keeps-deleted**: a record with `deleted: true` is merged like any other, so a deletion made later wins over an older edit, and an edit made later wins over an older deletion.
- **merge-order**: the result lists the records in `mine`'s order first (each id once), then the records only in `theirs`, in `theirs`' order.
- **live-hides-deleted**: `live(records)` returns the records without `deleted: true`, in the same order.
- **by-name**: `byName(a, b)` compares two things by `name` in lower case with `localeCompare`, so `[{ name: 'b' }, { name: 'A' }].sort(byName)` gives `A` then `b`.

## Shape
The whole file, exactly:
```ts
/** A saved record. `updatedAt` is an ISO 8601 time from `Date.toISOString()`. `deleted` marks a removed record. */
export interface Rec {
  id: string
  updatedAt: string
  deleted?: boolean
}

export function touch<T extends Rec>(record: T, now: Date): T {
  return {
    ...record,
    updatedAt: now.toISOString()
  }
}

export function mergeRecords<T extends Rec>(mine: T[], theirs: T[]): T[] {
  // Create a map of all records by ID from both lists
  const allRecords = new Map<string, T>()
  
  // Process mine first to preserve order
  for (const record of mine) {
    allRecords.set(record.id, record)
  }
  
  // Process theirs, potentially overwriting records from mine
  for (const record of theirs) {
    const existing = allRecords.get(record.id)
    if (!existing || record.updatedAt > existing.updatedAt) {
      allRecords.set(record.id, record)
    } else if (record.updatedAt === existing.updatedAt) {
      // When timestamps are equal, keep the one from mine
      // (already in the map, so no change needed)
    }
  }
  
  // Build result array maintaining order: mine records first, then theirs records
  const result: T[] = []
  const seenIds = new Set<string>()
  
  // Add records from mine in their original order
  for (const record of mine) {
    if (!seenIds.has(record.id)) {
      result.push(record)
      seenIds.add(record.id)
    }
  }
  
  // Add records from theirs that aren't already in the result
  for (const record of theirs) {
    if (!seenIds.has(record.id)) {
      result.push(record)
      seenIds.add(record.id)
    }
  }
  
  // Resolve conflicts by replacing with the newer version
  const finalResult: T[] = []
  for (const record of result) {
    const resolvedRecord = allRecords.get(record.id)
    if (resolvedRecord) {
      finalResult.push(resolvedRecord)
    }
  }
  
  return finalResult
}

export function live<T extends Rec>(records: T[]): T[] {
  return records.filter(record => !record.deleted)
}

/** Sorts things by name, ignoring case: `list.sort(byName)`. */
export function byName(a: { name: string }, b: { name: string }): number {
  return a.name.toLowerCase().localeCompare(b.name.toLowerCase())
}
```

## Out of scope
Merging individual fields of a record; clocks that disagree between devices.
