# planner persist.ts

**File:** `src/planner/persist.ts`
**Tests:** `tests/planner-persist.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/transfer.ts`

## Purpose
Loads and saves the Planner's data in whichever storage the user chose (this browser, a folder, or Google Drive).
Saving merges with what is already there, so changes made on another device are not lost.

## Interface
```ts
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'

export const DATA_FILE = 'planner.json'

export function loadData(store: TextStore, now: Date): Promise<PlannerData>
export function saveData(store: TextStore, data: PlannerData): Promise<PlannerData>
```

## Rules
- **load-empty**: when `store.read(DATA_FILE)` gives null, `loadData` resolves to `emptyData(now)`.
- **load**: otherwise it resolves to `parseJson` of the text; when that throws, `loadData` rejects with the same error.
- **save-new**: when there is no file yet, `saveData` writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.
- **save-merge**: when there is a file that `parseJson` can read, it writes `exportJson(mergeData(data, stored))` and resolves to the merged data.
- **save-unreadable**: when the file cannot be read as a backup, it writes `exportJson(data)` over it and resolves to `data`.

## Out of scope
Choosing the storage, retrying, locking.
