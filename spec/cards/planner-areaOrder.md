# planner areaOrder.ts

**File:** `src/planner/areaOrder.ts`
**Tests:** `tests/planner-areaOrder.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/lists.ts`, `src/shared/records.ts`

## Purpose
The order of the areas, and the live areas in that order.

## Interface
```ts
export function orderAreas(data: PlannerData, areaIds: string[], now: Date): PlannerData
export function liveAreas(data: PlannerData): Area[]
```

## Rules
- **order-areas** ("Areas for grouping lists should be sortable"): `orderAreas` works as `orderLists` in `lists.ts` does for lists: every id must be a live area (else `PlannerError` `That area no longer exists.`), each named once (else `PlannerError` `Name each area once.`); the named areas get `rank` 1, 2, 3 … in that order, then the other live areas follow in their `liveAreas` order. An area whose `rank` changes gets `updatedAt: now.toISOString()`; one whose rank stays the same keeps its `updatedAt`. Deleted areas are left exactly as they are.
- **live-areas**: `liveAreas` returns the areas that are not deleted, sorted by `rank` (smallest first), areas without a `rank` after those with one, keeping file order among equals; a new array, never `data.areas` itself.
- **never-mutates**: no function changes its input.

## Out of scope
Changing an area, which is in `areas.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Area, PlannerData } from './types.ts'
import { PlannerError } from './lists.ts'
import { live } from '../shared/records.ts'

export function orderAreas(data: PlannerData, areaIds: string[], now: Date): PlannerData {
  const liveAreasSet = new Set(live(data.areas).map(a => a.id))

  // Validate all area IDs exist
  for (const id of areaIds) {
    if (!liveAreasSet.has(id)) {
      throw new PlannerError('That area no longer exists.')
    }
  }

  // Check for duplicates
  const seen = new Set<string>()
  for (const id of areaIds) {
    if (seen.has(id)) {
      throw new PlannerError('Name each area once.')
    }
    seen.add(id)
  }

  // Get all live areas
  const allLiveAreas = live(data.areas)

  // Create a map of the ordered areas
  const orderedMap = new Map<string, number>()
  let rank = 1

  // First, add the specified areas in order
  for (const id of areaIds) {
    orderedMap.set(id, rank++)
  }

  // Then, add the remaining live areas in their current order
  for (const area of allLiveAreas) {
    if (!orderedMap.has(area.id)) {
      orderedMap.set(area.id, rank++)
    }
  }

  const updatedAreas = data.areas.map(area => {
    if (area.deleted) return area
    const newRank = orderedMap.get(area.id)
    if (newRank === undefined) return area

    // Only update if rank changes
    if (area.rank !== newRank) {
      return {
        ...area,
        rank: newRank,
        updatedAt: now.toISOString(),
      }
    }

    return {
      ...area,
      rank: newRank,
    }
  })

  return {
    ...data,
    areas: updatedAreas,
  }
}

export function liveAreas(data: PlannerData): Area[] {
  const areas = live(data.areas)
  return [...areas].sort((a, b) => {
    if (a.rank === undefined && b.rank === undefined) return 0
    if (a.rank === undefined) return 1
    if (b.rank === undefined) return -1
    if (a.rank !== b.rank) return a.rank - b.rank
    return 0
  })
}
```
