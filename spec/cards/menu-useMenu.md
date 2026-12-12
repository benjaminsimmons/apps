# menu useMenu.ts

**File:** `src/menu/useMenu.ts`
**Tests:** `tests/menu-useMenu.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/dates.ts`, `src/shared/TopBar.tsx`, `src/menu/types.ts`, `src/menu/transfer.ts`, `src/menu/persist.ts`

## Purpose
The React hook that holds the Menu planner's data: loads it from the chosen storage, applies each change, and
saves it. Every change goes through one function, `run`, so messages and saving work the same everywhere.
It works exactly like the Trip planner's `useTrips`.

## Interface
```ts
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import type { DateString, MenuData } from './types.ts'

export type Change = (data: MenuData, now: Date) => MenuData

export interface MenuApi {
  data: MenuData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  /** With `replaceUnreadable` true, this change's save may replace a menu file that could not be read (restore uses it). */
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
}

export const LOAD_FAILED = 'Your saved meals could not be read. Restore a backup from Import and export.'

export function systemClock(): Date
export function useMenu(store: TextStore, clock?: () => Date): MenuApi
```

## Rules
- **starts-empty**: before loading finishes, `data` is `emptyMenu()` and `loaded` is false.
- **loads**: it calls `loadData(store)`; when that resolves, `data` is the loaded data and `loaded` is true.
- **load-failed**: when loading rejects, `loaded` becomes true, `message` is `LOAD_FAILED`, and `data` stays empty.
- **today**: `today` is `todayString(clock())` from `src/shared/dates.ts`.
- **run-ok**: `run(change)` calls `change(current data, clock())`, makes the result the new `data`, clears `message`, sets `saveState` to `'saving'`, saves, returns true, and sets `saveState` to `'saved'` when saving resolves or `'failed'` when it rejects.
- **run-error**: when `change` throws a `MenuError`, `run` returns false, `message` becomes the error's message and `data` is unchanged. Other errors are thrown again. Check with `e instanceof MenuError` only.
- **save-order**: saves run one at a time, in order, each writing the newest data when it starts, exactly as in the Shape.
- **store-switch**: when `store` changes after the first load, it loads from the new store, sets `data` to `mergeData(current data, loaded data)` and saves that, so nothing is lost when switching.
- **clear-message**: `clearMessage()` sets `message` to `''`.
- **default-clock**: `clock` defaults to the module-level `systemClock`, which returns `new Date()`.
- **replace-unreadable**: `run(change, true)` saves with `saveData(store, latest.current, true)`, so a restored backup replaces a file that could not be read; every other save passes false. With a queue of saves, the flag belongs to the save it was asked for, exactly as in the Shape.

## Shape
```ts
import { useCallback, useEffect, useRef, useState } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { MenuError, emptyMenu } from './types.ts'
import type { DateString, MenuData } from './types.ts'
import { mergeData } from './transfer.ts'
import { loadData, saveData } from './persist.ts'

export function systemClock(): Date {
  return new Date()
}

export function useMenu(store: TextStore, clock: () => Date = systemClock): MenuApi {
  const [data, setData] = useState<MenuData>(() => emptyMenu())
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const latest = useRef<MenuData>(data)
  const hasLoaded = useRef(false)
  const queue = useRef<Promise<void>>(Promise.resolve())

  const save = useCallback((replaceUnreadable = false) => {
    setSaveState('saving')
    queue.current = queue.current
      .then(() => saveData(store, latest.current, replaceUnreadable))
      .then(() => setSaveState('saved'), () => setSaveState('failed'))
  }, [store])

  useEffect(() => {
    let cancelled = false
    loadData(store).then(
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
  }, [store, save])

  const run = useCallback((change: Change, replaceUnreadable = false): boolean => {
    let next: MenuData
    try {
      next = change(latest.current, clock())
    } catch (e) {
      if (e instanceof MenuError) { setMessage(e.message); return false }
      throw e
    }
    latest.current = next
    setData(next)
    setMessage('')
    save(replaceUnreadable)
    return true
  }, [clock, save])

  const clearMessage = useCallback(() => setMessage(''), [])
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage }
}
```

`SaveState` is imported from `src/shared/TopBar.tsx`, where it is declared once for every app; this file does not declare or export it.

## Out of scope
Choosing the storage.
