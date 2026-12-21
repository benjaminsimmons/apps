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
export function restoreSettings(mine: Settings, backup: Settings, now: Date): Settings
```

## Rules
- **extras**: `setExtras` returns new data with `settings.extras` set to `on`.
- **move-buttons**: `setMoveButtons` returns new data with `settings.moveButtons` set to `on` ("Remove order arrows from steps as they are now sortable").
- **stamp**: `stampSettings` returns `next` with `settings.changed` holding the time of each part that differs from `data`: `extras`, `moveButtons`, and `layout:<id>` for a layout added, changed or deleted. The time is `now`, or one millisecond after that part's time before when that is later (a fast clock on another device). When nothing differs it returns `next` itself. Every action that changes a setting or a task layout goes through it.
- **untouched**: true when there is no `changed`, both settings are off and there are no layouts.
- **merge-settings**: for each setting and each layout, the side with the later time wins; a layout missing on that side was deleted. With equal or no times, a setting that is on stays on and a layout on either side is kept, `mine`'s first. `changed` keeps the later time of each part. Merging the same settings gives the same text, so reading the file again never looks like a change.
- **restore-settings** ("Planner: restoring a backup leaves out its settings if you have changed any setting"): `restoreSettings(mine, backup, now)` stamps every part the backup holds: each key in its `changed`, `layout:<id>` for each of its layouts, `extras` and `moveButtons` when on, and each setting this version does not know. The time is `now`, or one millisecond after `mine`'s time for that part when that is later. It returns `mergeSettings(stamped, mine)`, so the backup's settings and layouts win like its tasks, a part only `mine` has is kept, and a setting the backup has off with no time does not switch off one that is on here. With nothing to stamp it is `mergeSettings(backup, mine)`.
- **never-mutates**: no function changes its input.
- **unknown-settings**: a setting this version does not know is taken from the side that changed it last, by `changed[key]`, or from `theirs` (the saved file) when the times are equal or missing.

## Out of scope
The boxes in Settings.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH

/** True for settings nobody has changed, as in an empty Planner. */
=======

/** The backup's settings merged into `mine`, the backup's winning like its tasks: every part it holds (each part it has a time for, each layout, a setting that is on, and any it does not know) is stamped `now`, or one millisecond after `mine`'s time when that is later. A part only `mine` has is kept. */
export function restoreSettings(mine: Settings, backup: Settings, now: Date): Settings {
  const keys = new Set([...Object.keys(backup.changed ?? {}), ...(backup.layouts ?? []).map((l) => layoutKey(l.id)), ...Object.keys(unknownParts(backup, KNOWN))])
  if (backup.extras) keys.add('extras')
  if (backup.moveButtons === true) keys.add('moveButtons')
  if (keys.size === 0) return mergeSettings(backup, mine)
  const changed = { ...backup.changed }
  for (const key of keys) changed[key] = new Date(Math.max(now.getTime(), (Date.parse(time(mine, key)) || 0) + 1)).toISOString()
  return mergeSettings({ ...backup, changed }, mine)
}

/** True for settings nobody has changed, as in an empty Planner. */
>>>>>>> REPLACE
```
