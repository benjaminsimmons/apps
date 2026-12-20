# shared useSavedData.ts

**File:** `src/shared/useSavedData.ts`
**Tests:** `tests/shared-useSavedData.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/TopBar.tsx`

## Purpose
The one place every app's data is loaded, saved and merged. Each app gives it a `Saving`: how its own file is read, written and merged,
its own error type and its own message. It holds people's data, so a change here needs a review for ways to lose or overwrite it.

## Interface
```ts
export interface Saving<D> {
  empty(now: Date): D
  load(store: TextStore, now: Date): Promise<D>
  save(store: TextStore, data: D, replaceUnreadable: boolean): Promise<unknown>
  /** Both sets of data together, the newest change to each record winning. */
  merge(mine: D, stored: D): D
  /** The app's own error, whose message is for the person. Any other error is thrown on. */
  errorType: new (message: string) => Error
  loadFailed: string
}
export interface SavedData<D> {
  data: D
  loaded: boolean
  message: string
  saveState: SaveState
  /** Makes one change and saves it. With `replaceUnreadable` true, the save may replace a file that could not be read. */
  run(change: (data: D, now: Date) => D, replaceUnreadable?: boolean): boolean
  clearMessage(): void
  /** Saves the newest data, after any save in progress. */
  save(): void
  /** The newest data, for code that runs later than the page was drawn. */
  current(): D
  /** Shows `next` as the newest data, without saving it. */
  take(next: D): void
  /** True once the file has been read, or could not be. */
  hasLoaded(): boolean
  /** True while a save is asked for and not finished. */
  isSaving(): boolean
  /** Ends when the saves asked for so far have finished, whether or not they worked. */
  whenSaved(): Promise<void>
}
export function systemClock(): Date
export function useSavedData<D>(store: TextStore, saving: Saving<D>, clock: () => Date, afterLoad?: () => void): SavedData<D>
```

## Rules
- **load**: until the file is read, `data` is `saving.empty(clock())` and `loaded` is false. Loading saves nothing. `afterLoad` runs after each load that works.
- **load-failed**: `loaded` becomes true, `message` is `saving.loadFailed`, `data` stays as it is, and nothing is written.
- **order**: saves run one at a time, in order, and each writes the newest data at the moment it starts, so the last save has every change.
- **replace-unreadable**: the flag belongs to the save it was asked for; every other save passes false.
- **save-failed**: `saveState` becomes `'failed'`, the change stays on the page, and the next save still runs and has it.
- **error**: an error that is `instanceof saving.errorType` becomes `message`, `run` returns false and nothing changes; any other error is thrown again. Never check an error's name: the production build renames classes.
- **switch**: when `store` changes after the first load, the new store's data is merged with what is on the page, shown, and saved to the new store.
- **take**: `take` shows newer data without saving it. The newest data is read with `current()` in any code that runs later.
- **clock**: a new `clock` or `afterLoad` function on a later render never loads the file again.

## Out of scope
Choosing the storage, sharing (in `src/menu/useMenu.ts`) and reading the file again (in `src/planner/usePlanner.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useCallback, useEffect, useRef, useState } from 'react'
import type { TextStore } from './storage.ts'
import type { SaveState } from './TopBar.tsx'

/** How one app's data is read, saved and merged. Make it once, outside the component. */
export interface Saving<D> {
  empty(now: Date): D
  load(store: TextStore, now: Date): Promise<D>
  save(store: TextStore, data: D, replaceUnreadable: boolean): Promise<unknown>
  /** Both sets of data together, the newest change to each record winning. */
  merge(mine: D, stored: D): D
  /** The app's own error, whose message is for the person. Any other error is thrown on. */
  errorType: new (message: string) => Error
  loadFailed: string
}

export interface SavedData<D> {
  data: D
  loaded: boolean
  message: string
  saveState: SaveState
  /** Makes one change and saves it. With `replaceUnreadable` true, the save may replace a file that could not be read. */
  run(change: (data: D, now: Date) => D, replaceUnreadable?: boolean): boolean
  clearMessage(): void
  /** Saves the newest data, after any save in progress. */
  save(): void
  /** The newest data, for code that runs later than the page was drawn. */
  current(): D
  /** Shows `next` as the newest data, without saving it. */
  take(next: D): void
  /** True once the file has been read, or could not be. */
  hasLoaded(): boolean
  /** True while a save is asked for and not finished. */
  isSaving(): boolean
  /** Ends when the saves asked for so far have finished, whether or not they worked. */
  whenSaved(): Promise<void>
}

export function systemClock(): Date {
  return new Date()
}

/** Loads an app's data from `store` and saves every change, one save at a time. `afterLoad` runs each time the file has been read. */
export function useSavedData<D>(store: TextStore, saving: Saving<D>, clock: () => Date, afterLoad?: () => void): SavedData<D> {
  const [data, setData] = useState<D>(() => saving.empty(clock()))
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const latest = useRef<D>(data)
  const read = useRef(false)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const waiting = useRef(0)
  // Kept in refs, so a new function from the caller on each render does not load the file again.
  const clockRef = useRef(clock)
  const afterLoadRef = useRef(afterLoad)
  useEffect(() => {
    clockRef.current = clock
    afterLoadRef.current = afterLoad
  })

  const take = useCallback((next: D) => {
    latest.current = next
    setData(next)
  }, [])

  const saveNewest = useCallback((replaceUnreadable: boolean) => {
    setSaveState('saving')
    waiting.current += 1
    queue.current = queue.current
      .then(() => saving.save(store, latest.current, replaceUnreadable))
      .then(() => setSaveState('saved'), () => setSaveState('failed'))
      .finally(() => { waiting.current -= 1 })
  }, [store, saving])
  const save = useCallback(() => saveNewest(false), [saveNewest])

  useEffect(() => {
    let cancelled = false
    saving.load(store, clockRef.current()).then(
      (stored) => {
        if (cancelled) return
        const first = !read.current
        read.current = true
        // After a change of store, what is on the page goes with it: merged with what is there, then saved.
        take(first ? stored : saving.merge(latest.current, stored))
        setLoaded(true)
        if (!first) save()
        afterLoadRef.current?.()
      },
      () => {
        if (cancelled) return
        read.current = true
        setLoaded(true)
        setMessage(saving.loadFailed)
      },
    )
    return () => { cancelled = true }
  }, [store, saving, save, take])

  const run = useCallback((change: (data: D, now: Date) => D, replaceUnreadable = false): boolean => {
    let next: D
    try {
      next = change(latest.current, clock())
    } catch (e) {
      if (e instanceof saving.errorType) { setMessage(e.message); return false }
      throw e
    }
    take(next)
    setMessage('')
    saveNewest(replaceUnreadable)
    return true
  }, [clock, saving, saveNewest, take])

  const clearMessage = useCallback(() => setMessage(''), [])
  const current = useCallback(() => latest.current, [])
  const hasLoaded = useCallback(() => read.current, [])
  const isSaving = useCallback(() => waiting.current > 0, [])
  const whenSaved = useCallback(() => queue.current, [])
  return { data, loaded, message, saveState, run, clearMessage, save, current, take, hasLoaded, isSaving, whenSaved }
}
```
