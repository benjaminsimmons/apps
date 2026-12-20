# exercise useExercise.ts

**File:** `src/exercise/useExercise.ts`
**Tests:** `tests/exercise-useExercise.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/TopBar.tsx`, `src/shared/dates.ts`, `src/shared/useSavedData.ts`, `src/exercise/types.ts`, `src/exercise/transfer.ts`, `src/exercise/persist.ts`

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
- **shared**: loading, saving in order, merging after a change of store, messages and unreadable files are all in `src/shared/useSavedData.ts`. This file only gives it `SAVING`, made once outside the hook.
- **today**: `today` is `todayString(clock())` from `src/shared/dates.ts`.
- **default-clock**: `clock` defaults to the module-level `systemClock`, which returns `new Date()`.

## Out of scope
Choosing the storage.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { systemClock, useSavedData, type Saving } from '../shared/useSavedData.ts'
import { ExerciseError, emptyExerciseData } from './types.ts'
import type { DateString, ExerciseData } from './types.ts'
import { mergeData } from './transfer.ts'
import { loadData, saveData } from './persist.ts'

export { systemClock }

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

const SAVING: Saving<ExerciseData> = {
  empty: emptyExerciseData, load: loadData, save: saveData, merge: mergeData, errorType: ExerciseError, loadFailed: LOAD_FAILED,
}

/** Exercise planner's data, loaded from `store` and saved after every change. */
export function useExercise(store: TextStore, clock: () => Date = systemClock): ExerciseApi {
  const { data, loaded, message, saveState, run, clearMessage } = useSavedData(store, SAVING, clock)
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage }
}
```
