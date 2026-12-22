# planner persist.ts

**File:** `src/planner/persist.ts`
**Tests:** `tests/planner-persist.test.ts`, `tests/planner-unknownParts.test.ts`
**Depends on:** `src/planner/agentCopies.ts`, `src/planner/workTypes.ts`, `src/shared/storage.ts`, `src/shared/persist.ts`, `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/transfer.ts`, `src/planner/customFields.ts`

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
- **load-claude** ("Planner: merge a copy file per agent, not only Claude's"): after the data file is loaded, `loadData` reads the copy of each agent in `COPY_AGENTS`, named `copyFile(agent)` (from `./agentCopies.ts`; Claude's is `CLAUDE_FILE`). With no copy it resolves to the data file alone. Otherwise each copy is read with `copyOnly(parseJson(text))`, so it brings no decisions or agent settings, and merged in with `mergeShared` (from `src/shared/persist.ts`); newer records win, and an unreadable copy, or one whose read throws, is skipped. Then `ownParts(data)` puts back the person's settings and `keepDecisions(merged, data)` puts back each task's decisions from the person's file. A broken data file still rejects, whatever the copies hold.
- **has-claude**: `hasCopy(store, agent)` resolves to true when `store.read(copyFile(agent))` gives text, false when it gives null or throws.
- **start-claude**: `startCopy(store, data, agent)` writes `exportJson(copyOnly(data))` to `copyFile(agent)` only when the read gives null; when the copy already exists it writes nothing. A failed read or write rejects.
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
import { exportJson, mergeData, ownParts, parseJson } from './transfer.ts'

=======
import { exportJson, mergeData, ownParts, parseJson } from './transfer.ts'
import { COPY_AGENTS, copyFile, copyOnly, keepDecisions } from './agentCopies.ts'
import type { AgentName } from './workTypes.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
async function readClaude(store: TextStore): Promise<string | null> {
=======
async function readCopy(store: TextStore, file: string): Promise<string | null> {
>>>>>>> REPLACE
<<<<<<< SEARCH
    return await store.read(CLAUDE_FILE)
=======
    return await store.read(file)
>>>>>>> REPLACE
<<<<<<< SEARCH
  const claude = await readClaude(store)
  // Claude's copy brings tasks, lists, areas, plans and custom fields; the settings stay the person's own.
  return claude === null ? data : { ...mergeShared(spec, data, [claude]), ...ownParts(data) }
=======
  const copies = (await Promise.all(COPY_AGENTS.map((a) => readCopy(store, copyFile(a))))).filter((t): t is string => t !== null)
  if (copies.length === 0) return data
  // Each agent's copy brings tasks, lists, areas, plans and custom fields, never decisions;
  // the settings and Ben's decisions stay the person's own.
  const copySpec = { ...spec, parse: (text: string) => copyOnly(parseJson(text)) }
  return keepDecisions({ ...mergeShared(copySpec, data, copies), ...ownParts(data) }, data)
>>>>>>> REPLACE
<<<<<<< SEARCH
export async function hasClaudeCopy(store: TextStore): Promise<boolean> {
  return (await readClaude(store)) !== null
=======
/** True when the agent's copy is there. */
export async function hasCopy(store: TextStore, agent: AgentName): Promise<boolean> {
  return (await readCopy(store, copyFile(agent))) !== null
>>>>>>> REPLACE
<<<<<<< SEARCH
export async function startClaudeCopy(store: TextStore, data: PlannerData): Promise<void> {
  if ((await store.read(CLAUDE_FILE)) === null) await store.write(CLAUDE_FILE, exportJson(data))
=======
/** Makes the agent's copy from the data, without Ben's decisions or the agent settings, unless it is already there. */
export async function startCopy(store: TextStore, data: PlannerData, agent: AgentName): Promise<void> {
  if ((await store.read(copyFile(agent))) === null) await store.write(copyFile(agent), exportJson(copyOnly(data)))
>>>>>>> REPLACE
```
