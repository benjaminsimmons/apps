# planner copyMerge.ts

**File:** `src/planner/copyMerge.ts`
**Tests:** `tests/planner-copyMerge.test.ts`
**Depends on:** `src/planner/types.ts`

## Purpose
The words for the line in Settings that says when Claude's copy was last merged in and how many changes it brought
("Planner: show when Claude's copy was last merged"), so Refresh can be checked at a glance. Pure functions: one
counts the changes a merge brought, one writes the line.

## Interface
```ts
import type { PlannerData } from './types.ts'

/** When Claude's copy was last merged in, and how many records it changed. */
export interface CopyMerge { at: string; changes: number }

export function mergeChanges(before: PlannerData, after: PlannerData): number
export function mergeLine(last: CopyMerge | undefined, now: Date): string
```

## Rules
- **count**: `mergeChanges(before, after)` counts the records in `after`'s `lists`, `tasks`, `areas` and `plans` that are
  new (no record with that `id` in the same array of `before`) or whose `updatedAt` differs from that record in `before`.
  A record that is the same in both does not count; nothing else in the data is counted. Two equal data give 0.
- **never**: `mergeLine(undefined, now)` gives `Claude's copy has not been merged in yet.`
- **when**: otherwise the line is `Claude's copy last merged in <when>, bringing <changes>.` where `<when>` is
  `just now` under one minute before `now`, `1 minute ago` / `<n> minutes ago` under an hour (whole minutes, rounded
  down), `1 hour ago` / `<n> hours ago` under a day (whole hours, rounded down), and otherwise `on <YYYY-MM-DD>`, the
  date of `at` in UTC. A time after `now` counts as `just now`.
- **changes**: `<changes>` is `no changes` for 0, `1 change` for 1, and `<n> changes` otherwise.
  Example: `mergeLine({ at: '2027-03-02T09:00:00.000Z', changes: 3 }, new Date('2027-03-02T09:30:00.000Z'))` gives
  `Claude's copy last merged in 30 minutes ago, bringing 3 changes.`

## Out of scope
Recording the merge (in usePlanner.ts) and showing the line in Settings: a later card wires these in.
