# trip useTrips.ts

**File:** `src/trip/useTrips.ts`
**Tests:** `tests/trip-useTrips.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/TopBar.tsx`, `src/shared/dates.ts`, `src/shared/useSavedData.ts`, `src/trip/types.ts`, `src/trip/transfer.ts`, `src/trip/persist.ts`

## Purpose
The React hook that holds the Trip planner's data: loads it from the chosen storage, applies each change, and
saves it. Every change goes through one function, `run`, so messages and saving work the same everywhere.

## Interface
```ts
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import type { DateString, TripData } from './types.ts'

export type Change = (data: TripData, now: Date) => TripData

export interface TripsApi {
  data: TripData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  /** With `replaceUnreadable` true, this change's save may replace a trips file that could not be read (restore uses it). */
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
}

export const LOAD_FAILED = 'Your saved trips could not be read. Restore a backup from Import and export.'

export function systemClock(): Date
export function useTrips(store: TextStore, clock?: () => Date): TripsApi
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
import { TripError, emptyTrips } from './types.ts'
import type { DateString, TripData } from './types.ts'
import { mergeData } from './transfer.ts'
import { loadData, saveData } from './persist.ts'

export { systemClock }

export type Change = (data: TripData, now: Date) => TripData

export interface TripsApi {
  data: TripData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  /** With `replaceUnreadable` true, this change's save may replace a trips file that could not be read (restore uses it). */
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
}

export const LOAD_FAILED = 'Your saved trips could not be read. Restore a backup from Import and export.'

const SAVING: Saving<TripData> = {
  empty: emptyTrips, load: loadData, save: saveData, merge: mergeData, errorType: TripError, loadFailed: LOAD_FAILED,
}

/** Trip planner's data, loaded from `store` and saved after every change. */
export function useTrips(store: TextStore, clock: () => Date = systemClock): TripsApi {
  const { data, loaded, message, saveState, run, clearMessage } = useSavedData(store, SAVING, clock)
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage }
}
```
