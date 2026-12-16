# planner usePlanner.ts

**File:** `src/planner/usePlanner.ts`
**Tests:** `tests/planner-usePlanner.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/TopBar.tsx`, `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/dates.ts`, `src/planner/transfer.ts`, `src/planner/persist.ts`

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
- **starts-empty**: before loading finishes, `data` is `emptyData(clock())` and `loaded` is false.
- **loads**: it calls `loadData(store, clock())`; when that resolves, `data` is the loaded data and `loaded` is true.
- **load-failed**: when loading rejects, `loaded` becomes true, `message` is `LOAD_FAILED`, and `data` stays empty.
- **today**: `today` is `todayString(clock())`.
- **run-ok**: `run(change)` calls `change(current data, clock())`, makes the result the new `data`, clears `message`, sets `saveState` to `'saving'`, calls `saveData(store, result)`, returns true, and sets `saveState` to `'saved'` when saving resolves, or `'failed'` when it rejects.
- **run-error**: when `change` throws a `PlannerError` (from `lists.ts`), `run` returns false, `message` becomes the error's message, and `data` is unchanged. Other errors are thrown again. Test it with `e instanceof PlannerError` only: the production build renames classes, so `constructor.name` or `e.name` checks fail there.
- **save-order**: saves run one at a time, in order: a save starts only after the one before it has finished, and each save writes `latest.current` (the newest data) at the moment it starts, exactly as in the Shape. So two quick changes never write at the same time, and the file ends with both.
- **replace-unreadable**: `run(change, true)` saves with `saveData(store, latest.current, true)`, so a restored backup replaces a file that could not be read; every other save passes false. With a queue of saves, the flag belongs to the save it was asked for, exactly as in the Shape.
- **refresh**: changes another app or Claude writes to the file show without a reload (#326 (Planner: show changes made to the file without a reload)). After the first load, the file is read again
  when the window gets focus (`window` `focus`), when the page becomes visible (`document` `visibilitychange` with `visibilityState` `'visible'`),
  and every `REFRESH_MS` (`window.setInterval`). A read is skipped while any save is still running or the page is hidden. The data read is merged with
  `mergeData(latest.current, stored)`; when that differs from the current data (compare `exportJson` of both) it becomes `data`. A refresh never saves,
  never changes `message` or `saveState`, and ignores a file that cannot be read. The listeners and the timer are removed when `store` changes or the page closes.
- **refresh-now**: `refresh()` waits for the save queue (`queue.current`) to finish, then reads the file with `loadData(store, clock())` and merges it with `mergeData(latest.current, stored)`, exactly as in the Shape. When the merged data differs from the current data (compare `exportJson`), it becomes `data` and the promise resolves to `Updated`; otherwise it resolves to `Up to date`. When the file cannot be read it resolves to `Could not read the file` and nothing changes. It never saves and never changes `message` or `saveState` (#333 (Planner: a Refresh button that rereads the saved file now)).
- **clear-message**: `clearMessage()` sets `message` to `''`.
- **store-switch**: when `store` changes after the first load, it loads from the new store, sets `data` to `mergeData(current data, loaded data)` and saves that to the new store, so nothing is lost when switching.
- **default-clock**: `clock` defaults to `systemClock`, which returns `new Date()`. The default must be the module-level `systemClock` function itself (never a new arrow function on each render), so the effect does not run again on every render.

## Shape
The imports are exactly:
```ts
import { useState, useEffect, useRef, useCallback } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import type { DateString, PlannerData } from './types.ts'
import { emptyData, PlannerError } from './lists.ts'
import { todayString } from './dates.ts'
import { loadData, saveData } from './persist.ts'
import { exportJson, mergeData } from './transfer.ts'
```
```ts
export function usePlanner(store: TextStore, clock: () => Date = systemClock): PlannerApi {
  const [data, setData] = useState<PlannerData>(() => emptyData(clock()))
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const latest = useRef<PlannerData>(data)   // the current data, read only inside callbacks
  const hasLoaded = useRef(false)             // read and written only inside callbacks

  const queue = useRef<Promise<void>>(Promise.resolve())   // the save in progress, if any
  const saving = useRef(0)                                  // saves asked for and not yet finished

  const save = useCallback((replaceUnreadable = false) => {
    setSaveState('saving')
    saving.current += 1
    queue.current = queue.current
      .then(() => saveData(store, latest.current, replaceUnreadable))
      .then(() => setSaveState('saved'), () => setSaveState('failed'))
      .finally(() => { saving.current -= 1 })
  }, [store])

  useEffect(() => {
    let cancelled = false
    loadData(store, clock()).then(
      (stored) => {
        if (cancelled) return
        const first = !hasLoaded.current
        hasLoaded.current = true
        const next = first ? stored : mergeData(latest.current, stored)
        latest.current = next
        setData(next)
        setLoaded(true)
        if (!first) save()
      },
      () => {
        if (cancelled) return
        hasLoaded.current = true
        setLoaded(true)
        setMessage(LOAD_FAILED)
      },
    )
    return () => { cancelled = true }
  }, [store, clock, save])

  useEffect(() => {
    const refresh = () => {
      if (!hasLoaded.current || saving.current > 0 || document.visibilityState === 'hidden') return
      loadData(store, clock()).then((stored) => {
        if (saving.current > 0) return
        const next = mergeData(latest.current, stored)
        if (exportJson(next) === exportJson(latest.current)) return
        latest.current = next
        setData(next)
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
  }, [store, clock])

  const run = useCallback((change: Change, replaceUnreadable = false): boolean => {
    let next: PlannerData
    try {
      next = change(latest.current, clock())
    } catch (e) {
      if (e instanceof PlannerError) { setMessage(e.message); return false }
      throw e
    }
    latest.current = next
    setData(next)
    setMessage('')
    save(replaceUnreadable)
    return true
  }, [clock, save])

  const refresh = useCallback((): Promise<string> =>
    queue.current
      .then(() => loadData(store, clock()))
      .then((stored) => {
        const next = mergeData(latest.current, stored)
        if (exportJson(next) === exportJson(latest.current)) return 'Up to date'
        latest.current = next
        setData(next)
        return 'Updated'
      }, () => 'Could not read the file'), [store, clock])

  const clearMessage = useCallback(() => setMessage(''), [])
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, refresh }
}
```

`SaveState` is imported from `src/shared/TopBar.tsx`, where it is declared once for every app; this file does not declare or export it.

## Out of scope
Undo, choosing the storage, debouncing saves, telling the person that the file changed.
