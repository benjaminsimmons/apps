# exercise useExercise.ts

**File:** `src/exercise/useExercise.ts`
**Tests:** `tests/exercise-useExercise.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/dates.ts`, `src/shared/TopBar.tsx`, `src/exercise/types.ts`, `src/exercise/transfer.ts`, `src/exercise/persist.ts`

## Purpose
The React hook that holds the Exercise planner's data: loads it from the chosen storage, applies each change, and
saves it. Every change goes through one function, `run`, so messages and saving work the same everywhere.
It works exactly like the Trip planner's `useTrips` and the Menu planner's `useMenu`. The save state's type, `SaveState`,
is the shared one in `src/shared/TopBar.tsx`, so the top bar and this hook agree on it.

## Interface
```ts
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import type { DateString, ExerciseData } from './types.ts'

export type Change = (data: ExerciseData, now: Date) => ExerciseData

export interface ExerciseApi {
  data: ExerciseData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  /** With `replaceUnreadable` true, this change's save may replace an exercise file that could not be read (restore uses it). */
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
}

export const LOAD_FAILED = 'Your saved exercise plans could not be read. Restore a backup from Import and export.'

export function systemClock(): Date
export function useExercise(store: TextStore, clock?: () => Date): ExerciseApi
```

## Rules
- **starts-empty**: before loading finishes, `data` is `emptyExerciseData()` and `loaded` is false.
- **loads**: it calls `loadData(store)`; when that resolves, `data` is the loaded data and `loaded` is true.
- **load-failed**: when loading rejects, `loaded` becomes true, `message` is `LOAD_FAILED`, and `data` stays empty.
- **today**: `today` is `todayString(clock())` from `src/shared/dates.ts`.
- **save-state-type**: `SaveState` is imported from `src/shared/TopBar.tsx`, exactly as in the Shape; this file never declares or exports its own.
- **run-ok**: `run(change)` calls `change(current data, clock())`, makes the result the new `data`, clears `message`, sets `saveState` to `'saving'`, saves, returns true, and sets `saveState` to `'saved'` when saving resolves or `'failed'` when it rejects.
- **run-error**: when `change` throws a `ExerciseError`, `run` returns false, `message` becomes the error's message and `data` is unchanged. Other errors are thrown again. Check with `e instanceof ExerciseError` only.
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
import { ExerciseError, emptyExerciseData } from './types.ts'
import type { DateString, ExerciseData } from './types.ts'
import { mergeData } from './transfer.ts'
import { loadData, saveData } from './persist.ts'

export function systemClock(): Date {
  return new Date()
}

export function useExercise(store: TextStore, clock: () => Date = systemClock): ExerciseApi {
  const [data, setData] = useState<ExerciseData>(() => emptyExerciseData())
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const latest = useRef<ExerciseData>(data)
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
    let next: ExerciseData
    try {
      next = change(latest.current, clock())
    } catch (e) {
      if (e instanceof ExerciseError) { setMessage(e.message); return false }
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

## Out of scope
Choosing the storage.
