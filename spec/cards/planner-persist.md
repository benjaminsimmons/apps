# planner persist.ts

**File:** `src/planner/persist.ts`
**Tests:** `tests/planner-persist.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/persist.ts`, `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/transfer.ts`

## Purpose
Loads and saves the Planner's data in whichever storage the user chose (this browser, a folder, or Google Drive).
Saving merges with what is already there, so changes made on another device are not lost.
The read, merge and unreadable-file steps are the shared `loadFile` and `saveFile` in `src/shared/persist.ts`;
this file only describes its own data file to them and keeps its exported names.

## Interface
```ts
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'

export const DATA_FILE = 'planner.json'

export function loadData(store: TextStore, now: Date): Promise<PlannerData>
export const UNREADABLE_FILE = 'planner.unreadable.json'
export const SAVE_BLOCKED = 'Your saved tasks could not be read, so Planner has not saved over them. Restore a backup from Import and export to replace them.'
export function saveData(store: TextStore, data: PlannerData, replaceUnreadable = false): Promise<PlannerData>
```

## Rules
- **load-empty**: when `store.read(DATA_FILE)` gives null, `loadData` resolves to `emptyData(now)`.
- **load**: otherwise it resolves to `parseJson` of the text; when that throws, `loadData` rejects with the same error.
- **save-new**: when there is no file yet, `saveData` writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.
- **save-merge**: when there is a file that `parseJson` can read, it writes `exportJson(mergeData(data, stored))` and resolves to the merged data.
- **save-unreadable**: when the file cannot be read as a backup, `saveData` rejects with `PlannerError(SAVE_BLOCKED)` and writes nothing, so a damaged or newer file is never overwritten. `export const SAVE_BLOCKED = 'Your saved tasks could not be read, so Planner has not saved over them. Restore a backup from Import and export to replace them.'`
- **save-replace**: when the file cannot be read as a backup and `replaceUnreadable` is true, `saveData` first writes the unreadable text, unchanged, to `UNREADABLE_FILE` (so nothing is lost), then writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.

## Shape
The whole file, exactly:
```ts
import type { TextStore } from '../shared/storage.ts'
import { loadFile, saveFile, type DataFile } from '../shared/persist.ts'
import type { PlannerData } from './types.ts'
import { emptyData, PlannerError } from './lists.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'

export const DATA_FILE = 'planner.json'
export const UNREADABLE_FILE = 'planner.unreadable.json'
export const SAVE_BLOCKED = 'Your saved tasks could not be read, so Planner has not saved over them. Restore a backup from Import and export to replace them.'

function plannerFile(now: Date): DataFile<PlannerData> {
  return {
    file: DATA_FILE,
    unreadableFile: UNREADABLE_FILE,
    empty: () => emptyData(now),
    parse: parseJson,
    serialise: exportJson,
    merge: mergeData,
    blocked: () => new PlannerError(SAVE_BLOCKED),
  }
}

export function loadData(store: TextStore, now: Date): Promise<PlannerData> {
  return loadFile(store, plannerFile(now))
}

export function saveData(store: TextStore, data: PlannerData, replaceUnreadable = false): Promise<PlannerData> {
  return saveFile(store, plannerFile(new Date()), data, replaceUnreadable)
}
```
`plannerFile` is not exported. `saveFile` never calls `empty`, so the time given to it in `saveData` is not used.

## Out of scope
Choosing the storage, retrying, locking.
