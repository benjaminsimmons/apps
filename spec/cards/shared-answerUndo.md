# shared answerUndo.ts

**File:** `src/shared/answerUndo.ts`
**Tests:** `tests/shared-answerUndo.test.ts`
**Depends on:** `src/shared/records.ts`

## Purpose
Undo for "Apply Gemini's changes" ("Apply changed data with Undo", part of "Apps: the Ask an AI panel opens Gemini's answer in a new page,
as a file or a checked web page, not as text on the page"). Each app keeps its data as before and after the change; one list at a time,
these put back every record the change altered and delete every record it added, and count what changed. Times (`updatedAt`) are ignored when comparing.

## Interface
```ts
import type { Rec } from './records.ts'

/** True when the two records are the same apart from `updatedAt`. */
export function sameRecord(a: Rec, b: Rec): boolean
/** How many records in `after` are new or different from `before`, apart from `updatedAt`, and not deleted. */
export function changedCount<T extends Rec>(before: T[], after: T[]): number
/** `current` with every record the change altered put back as it was, and every record it added marked deleted, each stamped `stamp`. */
export function putBack<T extends Rec>(before: T[], after: T[], current: T[], stamp: string): T[]
```

## Rules
- **same**: `sameRecord` compares `JSON.stringify` of each record with `updatedAt` set to `''`.
- **count**: `changedCount` counts the records in `after` without `deleted: true` that have no record with the same id in `before`, or one that is not `sameRecord`.
- **put-back**: `putBack` starts from a copy of `current`. For each record in `after` that is not `sameRecord` with the record of the same id in `before`
  (or has none): when `before` had it, that `before` record with `updatedAt: stamp` takes its place in `current` (added at the end when `current` lacks it);
  when `before` did not, the record in `current` with that id (or the `after` record) is marked `deleted: true` with `updatedAt: stamp`, in place or added at the end.
  Records the change left alone are not touched. The lists given are never changed.

## Shape
The whole file, exactly:
```ts
import type { Rec } from './records.ts'

/** True when the two records are the same apart from `updatedAt`. */
export function sameRecord(a: Rec, b: Rec): boolean {
  return JSON.stringify({ ...a, updatedAt: '' }) === JSON.stringify({ ...b, updatedAt: '' })
}

/** How many records in `after` are new or different from `before`, apart from `updatedAt`, and not deleted. */
export function changedCount<T extends Rec>(before: T[], after: T[]): number {
  const was = new Map(before.map((r) => [r.id, r]))
  return after.filter((a) => {
    if (a.deleted === true) return false
    const b = was.get(a.id)
    return b === undefined || !sameRecord(a, b)
  }).length
}

/** `current` with every record the change altered put back as it was, and every record it added marked deleted, each stamped `stamp`. */
export function putBack<T extends Rec>(before: T[], after: T[], current: T[], stamp: string): T[] {
  const was = new Map(before.map((r) => [r.id, r]))
  const out = [...current]
  for (const a of after) {
    const b = was.get(a.id)
    if (b !== undefined && sameRecord(a, b)) continue
    const back: T = b !== undefined
      ? { ...b, updatedAt: stamp }
      : { ...(current.find((r) => r.id === a.id) ?? a), deleted: true, updatedAt: stamp }
    const at = out.findIndex((r) => r.id === a.id)
    if (at >= 0) out[at] = back
    else out.push(back)
  }
  return out
}
```

## Out of scope
Making the change (each app's actions, which reuse their restore), and the Undo button (`./AskAiPanel.tsx`).
