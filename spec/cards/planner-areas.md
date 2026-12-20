# planner areas.ts

**File:** `src/planner/areas.ts`
**Tests:** `tests/planner-areas.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/lists.ts`, `src/shared/records.ts`

## Purpose
Areas (groups of lists, such as Home and Work): adding, renaming, archiving and deleting. "Live" means not marked `deleted: true`.

## Interface
```ts
export function setAreaArchived(data: PlannerData, areaId: string, on: boolean, now: Date): PlannerData
export function addArea(data: PlannerData, name: string, id: string, now: Date): PlannerData
export function deleteArea(data: PlannerData, areaId: string, now: Date): PlannerData
export function renameArea(data: PlannerData, areaId: string, name: string, now: Date): PlannerData
```

## Rules
- **area-archived**: `setAreaArchived` sets `archived: true` on the live area when `on`, and deletes its `archived` key when not, with `updatedAt: now.toISOString()` ("Allow lists to be grouped for example I may want to have a group called archive where I put this in so they're off the screen but I can restore them into an active group"). A missing or deleted area id returns the same data object.
- **add-area**: checks the name with `checkName(name, 'area', names of live areas)` from `lists.ts` and appends `{ id, name, updatedAt: now.toISOString() }` to `areas`.
- **delete-area**: marks the area `deleted: true` with `updatedAt`, and sets `areaId: null` (with `updatedAt`) on every list that had it. A missing area id returns the same data object.
- **rename-area** ("Areas Should be editable names"): `renameArea` checks the name with `checkName(name, 'area', names of the other live areas)` from `lists.ts`, so it is trimmed, an empty name throws `Give the area a name.` and another area's name (any case) throws `You already have an area called "<name>".`; keeping the area's own name is allowed. It returns new data with that area's `name` set to the checked name and `updatedAt: now.toISOString()`. A missing or deleted area id returns the same data object.
- **never-mutates**: no function changes its input.

## Out of scope
Their order, which is in `areaOrder.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { PlannerData } from './types.ts'
import { checkName } from './lists.ts'
import { live } from '../shared/records.ts'

export function setAreaArchived(data: PlannerData, areaId: string, on: boolean, now: Date): PlannerData {
  const areaIndex = data.areas.findIndex(a => a.id === areaId)
  if (areaIndex === -1) return data

  const updatedAreas = [...data.areas]
  if (on) {
    updatedAreas[areaIndex] = {
      ...updatedAreas[areaIndex],
      archived: true,
      updatedAt: now.toISOString(),
    }
  } else {
    // Remove the archived key
    const area = { ...updatedAreas[areaIndex] }
    delete area.archived
    area.updatedAt = now.toISOString()
    updatedAreas[areaIndex] = area
  }

  return {
    ...data,
    areas: updatedAreas,
  }
}

export function addArea(data: PlannerData, name: string, id: string, now: Date): PlannerData {
  const areaNames = live(data.areas).map(area => area.name)
  const checkedName = checkName(name, 'area', areaNames)

  const newArea = {
    id,
    name: checkedName,
    updatedAt: now.toISOString(),
  }

  return {
    ...data,
    areas: [...data.areas, newArea],
  }
}

export function deleteArea(data: PlannerData, areaId: string, now: Date): PlannerData {
  const areaIndex = data.areas.findIndex(a => a.id === areaId)
  if (areaIndex === -1) return data

  const updatedAreas = [...data.areas]
  updatedAreas[areaIndex] = {
    ...updatedAreas[areaIndex],
    deleted: true,
    updatedAt: now.toISOString(),
  }

  const updatedLists = data.lists.map(list => {
    if (list.areaId === areaId) {
      return {
        ...list,
        areaId: null,
        updatedAt: now.toISOString(),
      }
    }
    return list
  })

  return {
    ...data,
    areas: updatedAreas,
    lists: updatedLists,
  }
}

export function renameArea(data: PlannerData, areaId: string, name: string, now: Date): PlannerData {
  const area = data.areas.find(a => a.id === areaId)
  if (!area || area.deleted) return data

  const otherAreas = live(data.areas).filter(a => a.id !== areaId)
  const areaNames = otherAreas.map(a => a.name)
  const checkedName = checkName(name, 'area', areaNames)

  const updatedArea = {
    ...area,
    name: checkedName,
    updatedAt: now.toISOString(),
  }

  const areas = data.areas.map(a => a.id === areaId ? updatedArea : a)

  return {
    ...data,
    areas,
  }
}
```
