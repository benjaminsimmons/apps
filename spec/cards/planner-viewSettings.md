# planner viewSettings.ts

**File:** `src/planner/viewSettings.ts`
**Tests:** `tests/planner-viewSettings.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/unknownParts.ts`

## Purpose
The two settings that show more in Planner: the planning extras and the order buttons; and how the settings, task layouts included, are kept when two devices change them.

## Interface
```ts
export function setExtras(data: PlannerData, on: boolean): PlannerData
export function setMoveButtons(data: PlannerData, on: boolean): PlannerData
export function stampSettings(data: PlannerData, next: PlannerData, now: Date): PlannerData
export function untouched(s: Settings): boolean
export function mergeSettings(mine: Settings, theirs: Settings): Settings
```

## Rules
- **extras**: `setExtras` returns new data with `settings.extras` set to `on`.
- **move-buttons**: `setMoveButtons` returns new data with `settings.moveButtons` set to `on` ("Remove order arrows from steps as they are now sortable").
- **stamp**: `stampSettings` returns `next` with `settings.changed` holding the time of each part that differs from `data`: `extras`, `moveButtons`, and `layout:<id>` for a layout added, changed or deleted. The time is `now`, or one millisecond after that part's time before when that is later (a fast clock on another device). When nothing differs it returns `next` itself. Every action that changes a setting or a task layout goes through it.
- **untouched**: true when there is no `changed`, both settings are off and there are no layouts.
- **merge-settings**: for each setting and each layout, the side with the later time wins; a layout missing on that side was deleted. With equal or no times, a setting that is on stays on and a layout on either side is kept, `mine`'s first. `changed` keeps the later time of each part. Merging the same settings gives the same text, so reading the file again never looks like a change.
- **never-mutates**: no function changes its input.
- **unknown-settings**: a setting this version does not know is taken from the side that changed it last, by `changed[key]`, or from `theirs` (the saved file) when the times are equal or missing.

## Out of scope
The boxes in Settings.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { PlannerData, Settings, TaskLayout } from './types.ts'

=======
import type { PlannerData, Settings, TaskLayout } from './types.ts'
import { unknownParts } from './unknownParts.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH

const layoutKey = (id: string): string => `layout:${id}`
=======

const KNOWN = ['extras', 'moveButtons', 'layouts', 'changed']
const layoutKey = (id: string): string => `layout:${id}`
>>>>>>> REPLACE
<<<<<<< SEARCH
  const merged: Settings = { ...mine, extras: flag('extras') }
=======
  // A setting this version does not know: the side that changed it last, or the saved one when there are no times.
  const [m0, t0] = [mine, theirs].map((s) => unknownParts(s, KNOWN))
  const unknown = Object.fromEntries(Object.keys({ ...m0, ...t0 }).map((key) => [key, pick(key, m0[key] ?? t0[key], t0[key] ?? m0[key], t0[key] ?? m0[key])]))
  const merged: Settings = { ...mine, ...unknown, extras: flag('extras') }
>>>>>>> REPLACE
```
