# menu persist.ts

**File:** `src/menu/persist.ts`
**Tests:** `tests/menu-persist.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/menu/types.ts`, `src/menu/transfer.ts`

## Purpose
Loads and saves the Menu planner's data in whichever storage the user chose, in its own file. Saving merges with
what is already there, so changes made on another device are not lost. It works exactly like the Trip planner's.

## Interface
```ts
import type { TextStore } from '../shared/storage.ts'
import type { MenuData } from './types.ts'

export const DATA_FILE = 'menu.json'
/** Where an unreadable menu file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'menu.unreadable.json'
export const SAVE_BLOCKED = 'Your saved meals could not be read, so Menu planner has not saved over them. Restore a backup from Import and export.'

export function loadData(store: TextStore): Promise<MenuData>
export function saveData(store: TextStore, data: MenuData, replaceUnreadable = false): Promise<MenuData>
```

## Rules
- **load-empty**: when `store.read(DATA_FILE)` gives null, `loadData` resolves to `emptyMenu()`.
- **load**: otherwise it resolves to `parseJson` of the text; when that throws, `loadData` rejects with the same error.
- **save-new**: when there is no file yet, `saveData` writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.
- **save-merge**: when there is a file that `parseJson` can read, it writes `exportJson(mergeData(data, stored))` and resolves to the merged data.
- **save-unreadable**: when the file cannot be read as a backup and `replaceUnreadable` is false, `saveData` rejects with `new MenuError(SAVE_BLOCKED)` and writes nothing.
- **save-replace**: when the file cannot be read as a backup and `replaceUnreadable` is true, `saveData` first writes the unreadable text, unchanged, to `UNREADABLE_FILE` (so nothing is lost), then writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.

## Out of scope
Choosing the storage, retrying.
