# planner persist.ts

**File:** `src/planner/persist.ts`
**Tests:** `tests/planner-persist.test.ts`, `tests/planner-unknownParts.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/persist.ts`, `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/transfer.ts`, `src/planner/customFields.ts`

## Purpose
Loads and saves the Planner's data in whichever storage the user chose (this browser, a folder, or Google Drive).
Saving merges with what is already there, so changes made on another device are not lost.
The read, merge and unreadable-file steps are the shared `loadFile` and `saveFile` in `src/shared/persist.ts`;
this file only describes its own data file to them and keeps its exported names.
Claude can keep its own copy, `planner-claude.json`, beside the data file: loading merges it in, newest change winning,
so Claude's changes show without Claude ever writing the person's file
(#361 (Planner: merge Claude's own copy of the file, in a folder or in Drive)).

## Interface
```ts
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'

export const DATA_FILE = 'planner.json'

export function loadData(store: TextStore, now: Date): Promise<PlannerData>
export const UNREADABLE_FILE = 'planner.unreadable.json'
export const SAVE_BLOCKED = 'Your saved tasks could not be read, so Planner has not saved over them. Restore a backup from Import and export to replace them.'
export function saveData(store: TextStore, data: PlannerData, replaceUnreadable = false): Promise<PlannerData>
export const CLAUDE_FILE = 'planner-claude.json'
/** True when Claude's copy exists in `store`; false when it does not or cannot be read. */
export function hasClaudeCopy(store: TextStore): Promise<boolean>
/** Makes Claude's copy from `data` when there is none yet; leaves an existing copy alone. */
export function startClaudeCopy(store: TextStore, data: PlannerData): Promise<void>
```

## Rules
- **load-empty**: when `store.read(DATA_FILE)` gives null, `loadData` resolves to `emptyData(now)`.
- **load**: otherwise it resolves to `parseJson` of the text; when that throws, `loadData` rejects with the same error.
- **load-claude**: after the data file is loaded, `loadData` reads `CLAUDE_FILE`. When there is text, it resolves to `mergeShared(plannerFile(now), data, [text])` (from `src/shared/persist.ts`) with `settings: data.settings`, so Claude's copy never changes the person's settings, Claude's newer records win and an unreadable copy is skipped. When the read gives null or throws, it resolves to the data file alone. A broken data file still rejects, whatever Claude's copy holds.
- **has-claude**: `hasClaudeCopy(store)` resolves to true when `store.read(CLAUDE_FILE)` gives text, false when it gives null or throws.
- **start-claude**: `startClaudeCopy(store, data)` writes `exportJson(data)` to `CLAUDE_FILE` only when `store.read(CLAUDE_FILE)` gives null; when the copy already exists it writes nothing. A failed read or write rejects.
- **save-new**: when there is no file yet, `saveData` writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.
- **save-merge**: when there is a file that `parseJson` can read, it writes `exportJson(mergeData(data, stored))` and resolves to the merged data.
- **save-unreadable**: when the file cannot be read as a backup, `saveData` rejects with `PlannerError(SAVE_BLOCKED)` and writes nothing, so a damaged or newer file is never overwritten. `export const SAVE_BLOCKED = 'Your saved tasks could not be read, so Planner has not saved over them. Restore a backup from Import and export to replace them.'`
- **save-replace**: when the file cannot be read as a backup and `replaceUnreadable` is true, `saveData` first writes the unreadable text, unchanged, to `UNREADABLE_FILE` (so nothing is lost), then writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.
- **own-parts**: after Claude's copy is merged in, `ownParts(data)` puts back the person's settings and the unknown parts with no change times.

## Shape
The whole file, exactly:
```ts
import type { TextStore } from '../shared/storage.ts'
import { loadFile, mergeShared, saveFile, type DataFile } from '../shared/persist.ts'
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

export const CLAUDE_FILE = 'planner-claude.json'

async function readClaude(store: TextStore): Promise<string | null> {
  try {
    return await store.read(CLAUDE_FILE)
  } catch {
    return null
  }
}

export async function loadData(store: TextStore, now: Date): Promise<PlannerData> {
  const spec = plannerFile(now)
  const data = await loadFile(store, spec)
  const claude = await readClaude(store)
  // Claude's copy brings tasks, lists, areas and plans; the settings stay the person's own.
  return claude === null ? data : { ...mergeShared(spec, data, [claude]), settings: data.settings }
}

export async function hasClaudeCopy(store: TextStore): Promise<boolean> {
  return (await readClaude(store)) !== null
}

export async function startClaudeCopy(store: TextStore, data: PlannerData): Promise<void> {
  if ((await store.read(CLAUDE_FILE)) === null) await store.write(CLAUDE_FILE, exportJson(data))
}

export function saveData(store: TextStore, data: PlannerData, replaceUnreadable = false): Promise<PlannerData> {
  return saveFile(store, plannerFile(new Date()), data, replaceUnreadable)
}
```
`plannerFile` is not exported. `saveFile` never calls `empty`, so the time given to it in `saveData` is not used.

## Out of scope
Choosing the storage, retrying, locking, deleting Claude's copy (the person deletes the file).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { exportJson, mergeData, parseJson } from './transfer.ts'
=======
import { exportJson, mergeData, ownParts, parseJson } from './transfer.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  // Claude's copy brings tasks, lists, areas and plans; the settings stay the person's own.
  return claude === null ? data : { ...mergeShared(spec, data, [claude]), settings: data.settings }
=======
  // Claude's copy brings tasks, lists, areas, plans and custom fields; the settings stay the person's own.
  return claude === null ? data : { ...mergeShared(spec, data, [claude]), ...ownParts(data) }
>>>>>>> REPLACE
```
