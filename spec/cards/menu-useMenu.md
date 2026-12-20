# menu useMenu.ts

**File:** `src/menu/useMenu.ts`
**Tests:** `tests/menu-useMenu.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/TopBar.tsx`, `src/shared/dates.ts`, `src/shared/useSavedData.ts`, `src/menu/types.ts`, `src/menu/transfer.ts`, `src/menu/persist.ts`

## Purpose
The React hook that holds the Menu planner's data: loads it from the chosen storage, applies each change, and
saves it. Every change goes through one function, `run`, so messages and saving work the same everywhere.
It works exactly like the Trip planner's `useTrips`.

When the Menu planner is shared with someone through Google Drive (#282 (Apps: share an app with another person
through Google Drive, merged automatically)), `others` reads their copies of the file. The hook merges them in
after loading, once a minute while the page is on screen, whenever the page comes back on screen, and when the
person presses Sync now. A merge that changes anything is saved, so the other person's changes reach this
person's own file too.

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
  /** When the other people's copies were last merged in; null before the first time, and always without `others`. */
  syncedAt: Date | null
  /** Saves what is waiting, then merges the other people's copies in straight away. */
  syncNow(): void
}

/** Calls `check` once a minute while the page is on screen, and when it comes back on screen; returns a stop function. */
export type Watch = (check: () => void) => () => void
export function onScreenEveryMinute(doc: Document, win: Window): Watch

export const LOAD_FAILED = 'Your saved meals could not be read. Restore a backup from Import and export.'

export function systemClock(): Date
export function useMenu(store: TextStore, clock?: () => Date, others?: () => Promise<string[]>, watch?: Watch): MenuApi
```

## Rules
- **shared**: loading, saving in order, merging after a change of store, messages and unreadable files are all in `src/shared/useSavedData.ts`. This file gives it `SAVING`, made once outside the hook, and adds the sharing.
- **today**: `today` is `todayString(clock())` from `src/shared/dates.ts`.
- **default-clock**: `clock` defaults to the module-level `systemClock`, which returns `new Date()`.
- **others-merge**: with `others`, after each successful load the hook calls `others()` and sets `data` to `mergeOthers(current data, texts)` from `src/menu/persist.ts`; when `exportJson` of the result differs from `exportJson` of the current data it saves, and either way `syncedAt` becomes `clock()`. A rejected `others()` changes nothing and shows no message: the other person's file being out of reach must not stop this person's app.
- **others-watch**: with `others`, the hook calls `watch(check)` once (default `onScreenEveryMinute(document, window)`), where `check` does the merge above, and calls the stop function it returns when the hook goes away. Without `others`, `watch` is never called and `syncedAt` stays null.
- **sync-now**: `syncNow()` queues a save of the current data, then, once it has finished, does the merge above. Without `others` it only saves.
- **watch-default**: `onScreenEveryMinute(doc, win)` sets `win.setInterval` every 60000 ms, calling `check` only when `doc.visibilityState` is `'visible'`, and listens for `visibilitychange` on `doc`, calling `check` when it becomes `'visible'`. Its stop function clears the interval and removes the listener.

## Out of scope
Choosing the storage.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useCallback, useEffect, useRef, useState } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { systemClock, useSavedData, type Saving } from '../shared/useSavedData.ts'
import { MenuError, emptyMenu } from './types.ts'
import type { DateString, MenuData } from './types.ts'
import { exportJson, mergeData } from './transfer.ts'
import { loadData, mergeOthers, saveData } from './persist.ts'

export { systemClock }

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
  /** When the other people's copies were last merged in; null before the first time, and always without `others`. */
  syncedAt: Date | null
  /** Saves what is waiting, then merges the other people's copies in straight away. */
  syncNow(): void
}

export const LOAD_FAILED = 'Your saved meals could not be read. Restore a backup from Import and export.'

const SAVING: Saving<MenuData> = {
  empty: emptyMenu, load: loadData, save: saveData, merge: mergeData, errorType: MenuError, loadFailed: LOAD_FAILED,
}

/** Calls `check` once a minute while the page is on screen, and when it comes back on screen; returns a stop function. */
export type Watch = (check: () => void) => () => void

export function onScreenEveryMinute(doc: Document, win: Window): Watch {
  return (check) => {
    const timer = win.setInterval(() => { if (doc.visibilityState === 'visible') check() }, 60000)
    const shown = () => { if (doc.visibilityState === 'visible') check() }
    doc.addEventListener('visibilitychange', shown)
    return () => {
      win.clearInterval(timer)
      doc.removeEventListener('visibilitychange', shown)
    }
  }
}

/** Menu planner's data, loaded from `store` and saved after every change, with other people's shared copies merged in. */
export function useMenu(store: TextStore, clock: () => Date = systemClock, others?: () => Promise<string[]>, watch?: Watch): MenuApi {
  const [syncedAt, setSyncedAt] = useState<Date | null>(null)
  // Kept in refs, so a new function from the caller on each render does not restart loading or watching.
  const othersRef = useRef(others)
  const clockRef = useRef(clock)
  const mergeInRef = useRef(() => {})
  const { data, loaded, message, saveState, run, clearMessage, save, current, take, whenSaved } =
    useSavedData(store, SAVING, clock, () => mergeInRef.current())
  const sharing = others !== undefined

  const mergeIn = useCallback(() => {
    const read = othersRef.current
    if (read === undefined) return
    read().then(
      (texts) => {
        const next = mergeOthers(current(), texts)
        if (exportJson(next) !== exportJson(current())) {
          take(next)
          save()
        }
        setSyncedAt(clockRef.current())
      },
      () => undefined,
    )
  }, [current, take, save])

  useEffect(() => {
    othersRef.current = others
    clockRef.current = clock
    mergeInRef.current = mergeIn
  })

  useEffect(() => {
    if (!sharing) return
    const start = watch ?? onScreenEveryMinute(document, window)
    return start(mergeIn)
  }, [sharing, watch, mergeIn])

  const syncNow = useCallback(() => {
    save()
    void whenSaved().then(mergeIn)
  }, [save, whenSaved, mergeIn])

  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, syncedAt, syncNow }
}
```
