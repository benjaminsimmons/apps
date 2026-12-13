# menu useMenu.ts

**File:** `src/menu/useMenu.ts`
**Tests:** `tests/menu-useMenu.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/persist.ts`, `src/shared/dates.ts`, `src/shared/TopBar.tsx`, `src/menu/types.ts`, `src/menu/transfer.ts`, `src/menu/persist.ts`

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

- **others-merge**: with `others`, after each successful load the hook calls `others()` and sets `data` to `mergeOthers(current data, texts)` from `src/menu/persist.ts`; when `exportJson` of the result differs from `exportJson` of the current data it saves, and either way `syncedAt` becomes `clock()`. A rejected `others()` changes nothing and shows no message: the other person's file being out of reach must not stop this person's app.
- **others-watch**: with `others`, the hook calls `watch(check)` once (default `onScreenEveryMinute(document, window)`), where `check` does the merge above, and calls the stop function it returns when the hook goes away. Without `others`, `watch` is never called and `syncedAt` stays null.
- **sync-now**: `syncNow()` queues a save of the current data, then, once it has finished, does the merge above. Without `others` it only saves.
- **watch-default**: `onScreenEveryMinute(doc, win)` sets `win.setInterval` every 60000 ms, calling `check` only when `doc.visibilityState` is `'visible'`, and listens for `visibilitychange` on `doc`, calling `check` when it becomes `'visible'`. Its stop function clears the interval and removes the listener.

## Shape
The whole file, exactly:
```ts
import { useCallback, useEffect, useRef, useState } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { MenuError, emptyMenu } from './types.ts'
import type { DateString, MenuData } from './types.ts'
import { exportJson, mergeData } from './transfer.ts'
import { loadData, mergeOthers, saveData } from './persist.ts'

export function systemClock(): Date {
  return new Date()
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

export function useMenu(store: TextStore, clock: () => Date = systemClock, others?: () => Promise<string[]>, watch?: Watch): MenuApi {
  const [data, setData] = useState<MenuData>(() => emptyMenu())
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [syncedAt, setSyncedAt] = useState<Date | null>(null)
  const latest = useRef<MenuData>(data)
  const hasLoaded = useRef(false)
  const queue = useRef<Promise<void>>(Promise.resolve())
  // Kept in refs, so a new function from the caller on each render does not restart loading or watching.
  const othersRef = useRef(others)
  const clockRef = useRef(clock)
  useEffect(() => {
    othersRef.current = others
    clockRef.current = clock
  })
  const sharing = others !== undefined

  const save = useCallback((replaceUnreadable = false) => {
    setSaveState('saving')
    queue.current = queue.current
      .then(() => saveData(store, latest.current, replaceUnreadable))
      .then(() => setSaveState('saved'), () => setSaveState('failed'))
  }, [store])

  const mergeIn = useCallback(() => {
    const read = othersRef.current
    if (read === undefined) return
    read().then(
      (texts) => {
        const next = mergeOthers(latest.current, texts)
        if (exportJson(next) !== exportJson(latest.current)) {
          latest.current = next
          setData(next)
          save()
        }
        setSyncedAt(clockRef.current())
      },
      () => undefined,
    )
  }, [save])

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
        mergeIn()
      },
      () => {
        if (cancelled) return
        hasLoaded.current = true
        setLoaded(true)
        setMessage(LOAD_FAILED)
      },
    )
    return () => { cancelled = true }
  }, [store, save, mergeIn])

  useEffect(() => {
    if (!sharing) return
    const start = watch ?? onScreenEveryMinute(document, window)
    return start(mergeIn)
  }, [sharing, watch, mergeIn])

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

  const syncNow = useCallback(() => {
    save()
    queue.current = queue.current.then(() => mergeIn())
  }, [save, mergeIn])

  const clearMessage = useCallback(() => setMessage(''), [])
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, syncedAt, syncNow }
}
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
```

`SaveState` is imported from `src/shared/TopBar.tsx`, where it is declared once for every app; this file does not declare or export it.

## Out of scope
Choosing the storage.
