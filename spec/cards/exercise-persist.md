# exercise persist.ts

**File:** `src/exercise/persist.ts`
**Tests:** `tests/exercise-persist.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/persist.ts`, `src/exercise/types.ts`, `src/exercise/transfer.ts`

## Purpose
Loads and saves the Exercise planner's data in whichever storage the user chose, in its own file. Saving merges with
what is already there, so changes made on another device are not lost. It works exactly like the Menu planner's.
The read, merge and unreadable-file steps are the shared `loadFile` and `saveFile` in `src/shared/persist.ts`;
this file only describes its own data file to them and keeps its exported names.

## Interface
```ts
import type { TextStore } from '../shared/storage.ts'
import type { ExerciseData } from './types.ts'

export const DATA_FILE = 'exercise.json'
/** Where an unreadable exercise file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'exercise.unreadable.json'
export const SAVE_BLOCKED = 'Your saved exercise plans could not be read, so Exercise planner has not saved over them. Restore a backup from Import and export.'

export function loadData(store: TextStore): Promise<ExerciseData>
export function saveData(store: TextStore, data: ExerciseData, replaceUnreadable = false): Promise<ExerciseData>
```

## Rules
- **load-empty**: when `store.read(DATA_FILE)` gives null, `loadData` resolves to `emptyExerciseData()`.
- **load**: otherwise it resolves to `parseJson` of the text; when that throws, `loadData` rejects with the same error.
- **save-new**: when there is no file yet, `saveData` writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.
- **save-merge**: when there is a file that `parseJson` can read, it writes `exportJson(mergeData(data, stored))` and resolves to the merged data.
- **save-unreadable**: when the file cannot be read as a backup and `replaceUnreadable` is false, `saveData` rejects with `new ExerciseError(SAVE_BLOCKED)` and writes nothing.
- **save-replace**: when the file cannot be read as a backup and `replaceUnreadable` is true, `saveData` first writes the unreadable text, unchanged, to `UNREADABLE_FILE` (so nothing is lost), then writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.

## Shape
The whole file, exactly:
```ts
import type { TextStore } from '../shared/storage.ts'
import { loadFile, saveFile, type DataFile } from '../shared/persist.ts'
import { emptyExerciseData, ExerciseError, type ExerciseData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'

export const DATA_FILE = 'exercise.json'
/** Where an unreadable exercise file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'exercise.unreadable.json'
export const SAVE_BLOCKED = 'Your saved exercise plans could not be read, so Exercise planner has not saved over them. Restore a backup from Import and export.'

const EXERCISE_FILE: DataFile<ExerciseData> = {
  file: DATA_FILE,
  unreadableFile: UNREADABLE_FILE,
  empty: emptyExerciseData,
  parse: parseJson,
  serialise: exportJson,
  merge: mergeData,
  blocked: () => new ExerciseError(SAVE_BLOCKED),
}

export function loadData(store: TextStore): Promise<ExerciseData> {
  return loadFile(store, EXERCISE_FILE)
}

export function saveData(store: TextStore, data: ExerciseData, replaceUnreadable = false): Promise<ExerciseData> {
  return saveFile(store, EXERCISE_FILE, data, replaceUnreadable)
}
```
`EXERCISE_FILE` is not exported.

## Out of scope
Choosing the storage, retrying.
