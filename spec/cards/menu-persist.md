# menu persist.ts

**File:** `src/menu/persist.ts`
**Tests:** `tests/menu-persist.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/persist.ts`, `src/menu/types.ts`, `src/menu/transfer.ts`

## Purpose
Loads and saves the Menu planner's data in whichever storage the user chose, in its own file. Saving merges with
what is already there, so changes made on another device are not lost. It works exactly like the Trip planner's.
The read, merge and unreadable-file steps are the shared `loadFile` and `saveFile` in `src/shared/persist.ts`;
this file only describes its own data file to them and keeps its exported names.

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
/** Merges other people's shared copies of the menu file into `data`, skipping any that cannot be read. */
export function mergeOthers(data: MenuData, texts: string[]): MenuData
```

## Rules
- **load-empty**: when `store.read(DATA_FILE)` gives null, `loadData` resolves to `emptyMenu()`.
- **load**: otherwise it resolves to `parseJson` of the text; when that throws, `loadData` rejects with the same error.
- **save-new**: when there is no file yet, `saveData` writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.
- **save-merge**: when there is a file that `parseJson` can read, it writes `exportJson(mergeData(data, stored))` and resolves to the merged data.
- **save-unreadable**: when the file cannot be read as a backup and `replaceUnreadable` is false, `saveData` rejects with `new MenuError(SAVE_BLOCKED)` and writes nothing.
- **save-replace**: when the file cannot be read as a backup and `replaceUnreadable` is true, `saveData` first writes the unreadable text, unchanged, to `UNREADABLE_FILE` (so nothing is lost), then writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.

- **merge-others**: `mergeOthers(data, texts)` is `mergeShared(MENU_FILE, data, texts)` from `src/shared/persist.ts`: each text read with `parseJson` and merged in with `mergeData`, skipping any that cannot be read (#282 (Apps: share an app with another person through Google Drive, merged automatically)).

## Shape
The whole file, exactly:
```ts
import type { TextStore } from '../shared/storage.ts'
import { loadFile, mergeShared, saveFile, type DataFile } from '../shared/persist.ts'
import { emptyMenu, MenuError, type MenuData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'

export const DATA_FILE = 'menu.json'
/** Where an unreadable menu file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'menu.unreadable.json'
export const SAVE_BLOCKED = 'Your saved meals could not be read, so Menu planner has not saved over them. Restore a backup from Import and export.'

const MENU_FILE: DataFile<MenuData> = {
  file: DATA_FILE,
  unreadableFile: UNREADABLE_FILE,
  empty: emptyMenu,
  parse: parseJson,
  serialise: exportJson,
  merge: mergeData,
  blocked: () => new MenuError(SAVE_BLOCKED),
}

export function loadData(store: TextStore): Promise<MenuData> {
  return loadFile(store, MENU_FILE)
}

export function saveData(store: TextStore, data: MenuData, replaceUnreadable = false): Promise<MenuData> {
  return saveFile(store, MENU_FILE, data, replaceUnreadable)
}

/** Merges other people's shared copies of the menu file into `data`, skipping any that cannot be read. */
export function mergeOthers(data: MenuData, texts: string[]): MenuData {
  return mergeShared(MENU_FILE, data, texts)
}
```
`MENU_FILE` is not exported.

## Out of scope
Choosing the storage, retrying.
