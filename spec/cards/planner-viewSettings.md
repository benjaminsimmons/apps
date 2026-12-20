# planner viewSettings.ts

**File:** `src/planner/viewSettings.ts`
**Tests:** `tests/planner-viewSettings.test.ts`
**Depends on:** `src/planner/types.ts`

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

## Out of scope
The boxes in Settings.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { PlannerData, Settings, TaskLayout } from './types.ts'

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

const layoutKey = (id: string): string => `layout:${id}`
const time = (s: Settings, key: string): string => s.changed?.[key] ?? ''
const byId = (s: Settings): Map<string, TaskLayout> => new Map((s.layouts ?? []).map((l) => [l.id, l]))

/** `next` with the time of each setting and layout that changed, always later than its change before, even one from a device with a fast clock. The same `next` when none changed. */
export function stampSettings(data: PlannerData, next: PlannerData, now: Date): PlannerData {
  const [a, b] = [data.settings, next.settings]
  const [was, is] = [byId(a), byId(b)]
  const keys = [...new Set([...was.keys(), ...is.keys()])].filter((id) => was.get(id) !== is.get(id)).map(layoutKey)
  if (a.extras !== b.extras) keys.push('extras')
  if ((a.moveButtons === true) !== (b.moveButtons === true)) keys.push('moveButtons')
  if (keys.length === 0) return next
  const changed = { ...a.changed }
  for (const key of keys) changed[key] = new Date(Math.max(now.getTime(), (Date.parse(time(a, key)) || 0) + 1)).toISOString()
  return { ...next, settings: { ...b, changed } }
}

/** True for settings nobody has changed, as in an empty Planner. */
export function untouched(s: Settings): boolean {
  return s.changed === undefined && !s.extras && s.moveButtons !== true && (s.layouts ?? []).length === 0
}

/** Both copies' settings as one: for each setting and each layout, the side that changed it last wins. With no times, as in older files, a setting that is on and every layout are kept. */
export function mergeSettings(mine: Settings, theirs: Settings): Settings {
  const pick = <T>(key: string, m: T, t: T, even: T): T => {
    const [a, b] = [time(mine, key), time(theirs, key)]
    return a === b ? even : a > b ? m : t
  }
  const flag = (key: 'extras' | 'moveButtons'): boolean => {
    const [m, t] = [mine[key] === true, theirs[key] === true]
    return pick(key, m, t, m || t)
  }
  // Starts from `mine`, so settings that are the same keep their order and the file's text does not change.
  const merged: Settings = { ...mine, extras: flag('extras') }
  const moveButtons = flag('moveButtons')
  if (moveButtons || mine.moveButtons !== undefined) merged.moveButtons = moveButtons
  const [m, t] = [byId(mine), byId(theirs)]
  const layouts = [...new Set([...m.keys(), ...t.keys()])]
    .map((id) => pick(layoutKey(id), m.get(id), t.get(id), m.get(id) ?? t.get(id)))
    .filter((l) => l !== undefined)
  if (layouts.length > 0 || mine.layouts !== undefined) merged.layouts = layouts
  if (mine.changed !== undefined || theirs.changed !== undefined) {
    const changed = { ...mine.changed }
    for (const key of Object.keys(theirs.changed ?? {})) if (time(theirs, key) > time(mine, key)) changed[key] = time(theirs, key)
    merged.changed = changed
  }
  return merged
}
```
