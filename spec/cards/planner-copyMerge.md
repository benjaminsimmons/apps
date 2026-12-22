# planner copyMerge.ts

**File:** `src/planner/copyMerge.ts`
**Tests:** `tests/planner-copyMerge.test.ts`
**Depends on:** `src/planner/types.ts`, `src/shared/records.ts`, `src/shared/dates.ts`

## Purpose
The words for the line in Settings that says when Claude's copy was last merged in and how many changes it brought
("Planner: show the copy-merged line in Settings"), so Refresh can be checked at a glance. Pure functions: one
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
- **count**: `mergeChanges(before, after)` counts the records in `after`'s `lists`, `tasks`, `areas`, `plans`, `fields`,
  `searches` and `proposals` that are new (no record with that `id` in the same part of `before`) or whose `updatedAt`
  differs from that record in `before`. A record that is the same in both does not count. Two equal data give 0.
- **count-parts**: nothing else in the data counts (the settings never do). A part that is left out (`fields`,
  `searches` or `proposals` undefined) counts as empty: a record only in `before` never counts, and every record of
  a part left out of `before` counts as new.
- **never**: `mergeLine(undefined, now)` gives `Claude's copy has not been merged in yet.`
- **when**: otherwise the line is `Claude's copy last merged in <when>, bringing <changes>.` where `<when>` is
  `just now` under one minute before `now`, `1 minute ago` / `<n> minutes ago` under an hour (whole minutes, rounded
  down), `1 hour ago` / `<n> hours ago` under a day (whole hours, rounded down), and otherwise `on <YYYY-MM-DD>`, the
  date of `at` in local time, written by `todayString(new Date(at))` (from `../shared/dates.ts`). A time after `now`
  counts as `just now`.
- **changes**: `<changes>` is `no changes` for 0, `1 change` for 1, and `<n> changes` otherwise.
  Example: `mergeLine({ at: new Date(2027, 2, 2, 9, 0).toISOString(), changes: 3 }, new Date(2027, 2, 2, 9, 30))` gives
  `Claude's copy last merged in 30 minutes ago, bringing 3 changes.`

## Shape
The counting is one loop over the parts, written once:
```ts
const PARTS = ['lists', 'tasks', 'areas', 'plans', 'fields', 'searches', 'proposals'] as const

function records(data: PlannerData, part: (typeof PARTS)[number]): Rec[] {
  return data[part] ?? []
}

export function mergeChanges(before: PlannerData, after: PlannerData): number {
  let count = 0
  for (const part of PARTS) {
    const old = new Map(records(before, part).map((r) => [r.id, r.updatedAt]))
    for (const r of records(after, part)) if (old.get(r.id) !== r.updatedAt) count += 1
  }
  return count
}
```
`Rec` is imported as a type from `../shared/records.ts`. There is no `!` (non-null assertion) anywhere in the file.

## Out of scope
Recording the merge (`persist.ts`, `usePlanner.ts`) and showing the line (`ClaudeCopy.tsx`, `SettingsPage.tsx`).
A line for Qwen's or Gemini's copy.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { PlannerData } from './types.ts'
import type { Rec } from '../shared/records.ts'
import { todayString } from '../shared/dates.ts'

/** When Claude's copy was last merged in, and how many records it changed. */
export interface CopyMerge { at: string; changes: number }

const PARTS = ['lists', 'tasks', 'areas', 'plans', 'fields', 'searches', 'proposals'] as const

function records(data: PlannerData, part: (typeof PARTS)[number]): Rec[] {
  return data[part] ?? []
}

export function mergeChanges(before: PlannerData, after: PlannerData): number {
  let count = 0
  for (const part of PARTS) {
    const old = new Map(records(before, part).map((r) => [r.id, r.updatedAt]))
    for (const r of records(after, part)) if (old.get(r.id) !== r.updatedAt) count += 1
  }
  return count
}

function when(at: string, now: Date): string {
  const minutes = Math.floor((now.getTime() - new Date(at).getTime()) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  return `on ${todayString(new Date(at))}`
}

function changes(count: number): string {
  if (count === 0) return 'no changes'
  return count === 1 ? '1 change' : `${count} changes`
}

export function mergeLine(last: CopyMerge | undefined, now: Date): string {
  if (last === undefined) return "Claude's copy has not been merged in yet."
  return `Claude's copy last merged in ${when(last.at, now)}, bringing ${changes(last.changes)}.`
}
```
