# planner viewSettings.ts

**File:** `src/planner/viewSettings.ts`
**Tests:** `tests/planner-viewSettings.test.ts`
**Depends on:** `src/planner/types.ts`

## Purpose
The two settings that show more in Planner: the planning extras and the order buttons.

## Interface
```ts
export function setExtras(data: PlannerData, on: boolean): PlannerData
export function setMoveButtons(data: PlannerData, on: boolean): PlannerData
```

## Rules
- **extras**: `setExtras` returns new data with `settings.extras` set to `on`.
- **move-buttons**: `setMoveButtons` returns new data with `settings.moveButtons` set to `on` ("Remove order arrows from steps as they are now sortable").
- **never-mutates**: no function changes its input.

## Out of scope
The boxes in Settings.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { PlannerData } from './types.ts'

export function setExtras(data: PlannerData, on: boolean): PlannerData {
  return {
    ...data,
    settings: {
      ...data.settings,
      extras: on,
    },
  }
}

export function setMoveButtons(data: PlannerData, on: boolean): PlannerData {
  return {
    ...data,
    settings: {
      ...data.settings,
      moveButtons: on,
    },
  }
}
```
