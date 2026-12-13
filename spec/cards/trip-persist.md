# trip persist.ts

**File:** `src/trip/persist.ts`
**Tests:** `tests/trip-persist.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/persist.ts`, `src/trip/types.ts`, `src/trip/transfer.ts`

## Purpose
Loads and saves the Trip planner's data in whichever storage the user chose, in its own file. Saving merges with
what is already there, so changes made on another device are not lost.
The read, merge and unreadable-file steps are the shared `loadFile` and `saveFile` in `src/shared/persist.ts`;
this file only describes its own data file to them and keeps its exported names.

## Interface
```ts
import type { TextStore } from '../shared/storage.ts'
import type { TripData } from './types.ts'

export const DATA_FILE = 'trip.json'
/** Where an unreadable trips file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'trip.unreadable.json'
export const SAVE_BLOCKED = 'Your saved trips could not be read, so Trip planner has not saved over them. Restore a backup from Import and export.'

export function loadData(store: TextStore): Promise<TripData>
export function saveData(store: TextStore, data: TripData, replaceUnreadable = false): Promise<TripData>
```

## Rules
- **load-empty**: when `store.read(DATA_FILE)` gives null, `loadData` resolves to `emptyTrips()`.
- **load**: otherwise it resolves to `parseJson` of the text; when that throws, `loadData` rejects with the same error.
- **save-new**: when there is no file yet, `saveData` writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.
- **save-merge**: when there is a file that `parseJson` can read, it writes `exportJson(mergeData(data, stored))` and resolves to the merged data.
- **save-unreadable**: when the file cannot be read as a backup and `replaceUnreadable` is false, `saveData` rejects with `new TripError(SAVE_BLOCKED)` and writes nothing.
- **save-replace**: when the file cannot be read as a backup and `replaceUnreadable` is true, `saveData` first writes the unreadable text, unchanged, to `UNREADABLE_FILE` (so nothing is lost), then writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.

## Shape
The whole file, exactly:
```ts
import type { TextStore } from '../shared/storage.ts'
import { loadFile, saveFile, type DataFile } from '../shared/persist.ts'
import { emptyTrips, TripError, type TripData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'

export const DATA_FILE = 'trip.json'
/** Where an unreadable trips file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'trip.unreadable.json'
export const SAVE_BLOCKED = 'Your saved trips could not be read, so Trip planner has not saved over them. Restore a backup from Import and export.'

const TRIP_FILE: DataFile<TripData> = {
  file: DATA_FILE,
  unreadableFile: UNREADABLE_FILE,
  empty: emptyTrips,
  parse: parseJson,
  serialise: exportJson,
  merge: mergeData,
  blocked: () => new TripError(SAVE_BLOCKED),
}

export function loadData(store: TextStore): Promise<TripData> {
  return loadFile(store, TRIP_FILE)
}

export function saveData(store: TextStore, data: TripData, replaceUnreadable = false): Promise<TripData> {
  return saveFile(store, TRIP_FILE, data, replaceUnreadable)
}
```
`TRIP_FILE` is not exported.

## Out of scope
Choosing the storage, retrying.
