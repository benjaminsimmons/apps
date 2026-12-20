# planner usePlanner.ts

**File:** `src/planner/usePlanner.ts`
**Tests:** `tests/planner-usePlanner.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/TopBar.tsx`, `src/shared/useSavedData.ts`, `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/dates.ts`, `src/planner/persist.ts`, `src/planner/transfer.ts`

## Purpose
The React hook that holds the Planner's data: loads it from the chosen storage, applies each change, and saves it.
Every change goes through one function, `run`, so error messages and saving work the same everywhere.

## Interface
```ts
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import type { DateString, PlannerData } from './types.ts'

export type Change = (data: PlannerData, now: Date) => PlannerData

export interface PlannerApi {
  data: PlannerData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
  /** Reads the file again now, after any save in progress, and says what happened. */
  refresh(): Promise<string>
}

/** How often the file is read again while the page is open: once a minute. */
export const REFRESH_MS = 60_000
export const LOAD_FAILED = 'Your saved tasks could not be read. Restore a backup from Import and export.'

export function systemClock(): Date
export function usePlanner(store: TextStore, clock?: () => Date): PlannerApi
```

## Rules
- **shared**: loading, saving in order, merging after a change of store, messages and unreadable files are all in `src/shared/useSavedData.ts`. This file gives it `SAVING`, made once outside the hook, and adds reading the file again.
- **today**: `today` is `todayString(clock())`.
- **default-clock**: `clock` defaults to `systemClock`, which returns `new Date()`. The default must be the module-level `systemClock` function itself (never a new arrow function on each render), so the effect does not run again on every render.
- **refresh**: changes another app or Claude writes to the file show without a reload (#326 (Planner: show changes made to the file without a reload)). After the first load, the file is read again
  when the window gets focus (`window` `focus`), when the page becomes visible (`document` `visibilitychange` with `visibilityState` `'visible'`),
  and every `REFRESH_MS` (`window.setInterval`). A read is skipped while any save is still running or the page is hidden. The data read is merged with
  `mergeData(current(), stored)`; when that differs from the current data (compare `exportJson` of both) it becomes `data`. A refresh never saves,
  never changes `message` or `saveState`, and ignores a file that cannot be read. The listeners and the timer are removed when `store` changes or the page closes.
- **refresh-now**: `refresh()` waits for the saves asked for so far (`whenSaved()`) to finish, then reads the file with `loadData(store, clock())` and merges it with `mergeData(current(), stored)`. When the merged data differs from the current data (compare `exportJson`), it becomes `data` and the promise resolves to `Updated`; otherwise it resolves to `Up to date`. When the file cannot be read it resolves to `Could not read the file` and nothing changes. It never saves and never changes `message` or `saveState` (#333 (Planner: a Refresh button that rereads the saved file now)).

## Out of scope
Undo, choosing the storage, debouncing saves, telling the person that the file changed.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useCallback, useEffect } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { systemClock, useSavedData, type Saving } from '../shared/useSavedData.ts'
import type { DateString, PlannerData } from './types.ts'
import { emptyData, PlannerError } from './lists.ts'
import { todayString } from './dates.ts'
import { loadData, saveData } from './persist.ts'
import { exportJson, mergeData } from './transfer.ts'

export { systemClock }

export type Change = (data: PlannerData, now: Date) => PlannerData

export interface PlannerApi {
  data: PlannerData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
  /** Reads the file again now, after any save in progress, and says what happened. */
  refresh(): Promise<string>
}

/** How often the file is read again while the page is open: once a minute. */
export const REFRESH_MS = 60_000
export const LOAD_FAILED = 'Your saved tasks could not be read. Restore a backup from Import and export.'

const SAVING: Saving<PlannerData> = {
  empty: emptyData, load: loadData, save: saveData, merge: mergeData, errorType: PlannerError, loadFailed: LOAD_FAILED,
}

/** Planner's data, loaded from `store`, saved after every change, and read again once a minute for changes made elsewhere. */
export function usePlanner(store: TextStore, clock: () => Date = systemClock): PlannerApi {
  const { data, loaded, message, saveState, run, clearMessage, current, take, hasLoaded, isSaving, whenSaved } = useSavedData(store, SAVING, clock)

  useEffect(() => {
    const refresh = () => {
      if (!hasLoaded() || isSaving() || document.visibilityState === 'hidden') return
      loadData(store, clock()).then((stored) => {
        if (isSaving()) return
        const next = mergeData(current(), stored)
        if (exportJson(next) === exportJson(current())) return
        take(next)
      }, () => undefined)
    }
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', onVisible)
    const timer = window.setInterval(refresh, REFRESH_MS)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', onVisible)
      window.clearInterval(timer)
    }
  }, [store, clock, current, take, hasLoaded, isSaving])

  const refresh = useCallback((): Promise<string> =>
    whenSaved()
      .then(() => loadData(store, clock()))
      .then((stored) => {
        const next = mergeData(current(), stored)
        if (exportJson(next) === exportJson(current())) return 'Up to date'
        take(next)
        return 'Updated'
      }, () => 'Could not read the file'), [store, clock, current, take, whenSaved])

  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, refresh }
}
```
