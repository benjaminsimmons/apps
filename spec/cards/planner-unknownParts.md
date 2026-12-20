# planner unknownParts.ts

**File:** `src/planner/unknownParts.ts`
**Tests:** none
**Depends on:** `src/shared/records.ts`

## Purpose
Keeps the parts of the saved file this version does not know, so a device on an older version never removes what a newer one saved.

## Interface
```ts
export type Parts = Record<string, unknown>
export function unknownParts(part: object, known: readonly string[]): Parts
export function mergeUnknown(mine: Parts, theirs: Parts): Parts
export function touchUnknown(parts: Parts, now: Date): Parts
export function plainParts(parts: Parts): Parts
```

## Rules
- **merge**: lists of records merge by change time; anything else is taken from `theirs`, the saved file.
- **touch**: restored records get the time `now`.

## Out of scope
The screens.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { mergeRecords, touch, type Rec } from '../shared/records.ts'

/** Parts of the file this version does not know, such as those a later version adds. They are kept as they are. */
export type Parts = Record<string, unknown>

/** The entries of `part` whose names are not in `known`. */
export function unknownParts(part: object, known: readonly string[]): Parts {
  return Object.fromEntries(Object.entries(part).filter(([key]) => !known.includes(key)))
}

const isRecords = (v: unknown): v is Rec[] =>
  Array.isArray(v) && v.every((r: unknown) => typeof r === 'object' && r !== null && 'id' in r && typeof r.id === 'string' && 'updatedAt' in r && typeof r.updatedAt === 'string')

/** Both sides' unknown parts. Records merge by change time. Anything else is taken from `theirs`, the saved file, because this version never changes it. */
export function mergeUnknown(mine: Parts, theirs: Parts): Parts {
  const merged = { ...mine, ...theirs }
  for (const key of Object.keys(mine)) {
    const [m, t] = [mine[key], theirs[key]]
    if (isRecords(m) && isRecords(t)) merged[key] = mergeRecords(m, t)
  }
  return merged
}

/** Restored records count as changed now, so they win over the ones in use. */
export function touchUnknown(parts: Parts, now: Date): Parts {
  return Object.fromEntries(Object.entries(parts).map(([key, v]) => [key, isRecords(v) ? v.map((r) => touch(r, now)) : v]))
}

/** The parts that are not records, which have no change time to merge by. */
export function plainParts(parts: Parts): Parts {
  return Object.fromEntries(Object.entries(parts).filter(([, v]) => !isRecords(v)))
}
```
