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
export function stampSettings(data: PlannerData, next: PlannerData, now: Date): PlannerData
```

## Rules
- **extras**: `setExtras` returns new data with `settings.extras` set to `on`.
- **move-buttons**: `setMoveButtons` returns new data with `settings.moveButtons` set to `on` ("Remove order arrows from steps as they are now sortable").
- **stamp**: `stampSettings` returns `next` with `settings.updatedAt` set to `now`, or to one millisecond after `data.settings.updatedAt` when that is later (a fast clock on another device), or `next` itself when its `settings` is the same object as `data.settings`. Every action that changes a setting or a task layout goes through it.
- **never-mutates**: no function changes its input.

## Out of scope
The boxes in Settings.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
      moveButtons: on,
    },
  }
}
=======
      moveButtons: on,
    },
  }
}

/** `next` with the time its settings changed, always later than the change before, even one from a device with a fast clock. The same `next` when its settings did not change. */
export function stampSettings(data: PlannerData, next: PlannerData, now: Date): PlannerData {
  if (next.settings === data.settings) return next
  const before = data.settings.updatedAt
  const time = before === undefined ? now.getTime() : Math.max(now.getTime(), Date.parse(before) + 1)
  return { ...next, settings: { ...next.settings, updatedAt: new Date(time).toISOString() } }
}
>>>>>>> REPLACE
```
