# planner persist.ts

**File:** `src/planner/persist.ts`
**Tests:** `tests/planner-persist.test.ts`, `tests/planner-unknownParts.test.ts`, `tests/planner-persist-claudeCount.test.ts`
**Depends on:** `src/planner/agentCopies.ts`, `src/planner/workTypes.ts`, `src/shared/storage.ts`, `src/shared/persist.ts`, `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/transfer.ts`, `src/planner/customFields.ts`, `src/planner/copyMerge.ts`

## Purpose
Loads and saves the Planner's data in whichever storage the user chose (this browser, a folder, or Google Drive).
Saving merges with what is already there, so changes made on another device are not lost.
The read, merge and unreadable-file steps are the shared `loadFile` and `saveFile` in `src/shared/persist.ts`;
this file only describes its own data file to them and keeps its exported names.
Claude can keep its own copy, `planner-claude.json`, beside the data file: loading merges it in, newest change winning,
so Claude's changes show without Claude ever writing the person's file
(#361 (Planner: merge Claude's own copy of the file, in a folder or in Drive)).
Loading also says how many records Claude's copy brought, for the line in Settings ("Planner: show the copy-merged line in Settings").

## Interface
```ts
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'
import type { AgentName } from './workTypes.ts'

export const DATA_FILE = 'planner.json'
export const UNREADABLE_FILE = 'planner.unreadable.json'
export const SAVE_BLOCKED = 'Your saved tasks could not be read, so Planner has not saved over them. Restore a backup from Import and export to replace them.'
export const CLAUDE_FILE = 'planner-claude.json'

/** The data with every agent's copy merged in, and how many records Claude's copy brought; `claude` is null when Claude's copy was not merged in. */
export interface Loaded { data: PlannerData; claude: number | null }

export function loadCounted(store: TextStore, now: Date): Promise<Loaded>
export function loadData(store: TextStore, now: Date): Promise<PlannerData>
/** True when the agent's copy is there. */
export function hasCopy(store: TextStore, agent: AgentName): Promise<boolean>
/** Makes the agent's copy from the data, without Ben's decisions or the agent settings, unless it is already there. */
export function startCopy(store: TextStore, data: PlannerData, agent: AgentName): Promise<void>
export function saveData(store: TextStore, data: PlannerData, replaceUnreadable = false): Promise<PlannerData>
```

## Rules
- **load-empty**: when `store.read(DATA_FILE)` gives null, `loadData` resolves to `emptyData(now)`.
- **load**: otherwise it resolves to `parseJson` of the text; when that throws, `loadData` rejects with the same error.
- **load-claude** ("Planner: merge a copy file per agent, not only Claude's"): after the data file is loaded, `loadData` reads the copy of each agent in `COPY_AGENTS`, named `copyFile(agent)` (from `./agentCopies.ts`; Claude's is `CLAUDE_FILE`). With no copy it resolves to the data file alone. Otherwise each copy is read with `copyOnly(parseJson(text))`, so it brings no decisions or agent settings, and merged in with `mergeShared` (from `src/shared/persist.ts`); newer records win, and an unreadable copy, or one whose read throws, is skipped. Then `ownParts(data)` puts back the person's settings and `keepDecisions(merged, data)` puts back each task's decisions from the person's file. A broken data file still rejects, whatever the copies hold.
- **load-counted**: `loadData(store, now)` resolves to the `data` of `loadCounted(store, now)`, and rejects when it rejects; there is one way of loading, not two.
- **count-claude**: `loadCounted`'s `claude` is `mergeChanges(data, withClaude)` (from `./copyMerge.ts`), where `data` is the person's file as loaded and `withClaude` is that file with Claude's copy alone merged in (`mergeData(data, copyOnly(parseJson(text)))`), so another agent's copy never adds to it. Example: a file with task `a`, and Claude's copy with `a` changed later and a new task `c`, gives `claude` 2.
- **count-claude-unread**: `claude` is null when Claude's copy is missing, its read throws, or `parseJson` cannot read it; 0 when it is read and brings nothing new.
- **has-claude**: `hasCopy(store, agent)` resolves to true when `store.read(copyFile(agent))` gives text, false when it gives null or throws.
- **start-claude**: `startCopy(store, data, agent)` writes `exportJson(copyOnly(data))` to `copyFile(agent)` only when the read gives null; when the copy already exists it writes nothing. A failed read or write rejects.
- **save-new**: when there is no file yet, `saveData` writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.
- **save-merge**: when there is a file that `parseJson` can read, it writes `exportJson(mergeData(data, stored))` and resolves to the merged data.
- **save-unreadable**: when the file cannot be read as a backup, `saveData` rejects with `PlannerError(SAVE_BLOCKED)` and writes nothing, so a damaged or newer file is never overwritten.
- **save-replace**: when the file cannot be read as a backup and `replaceUnreadable` is true, `saveData` first writes the unreadable text, unchanged, to `UNREADABLE_FILE` (so nothing is lost), then writes `exportJson(data)` to `DATA_FILE` and resolves to `data`.
- **own-parts**: after Claude's copy is merged in, `ownParts(data)` puts back the person's settings and the unknown parts with no change times.

`plannerFile`, the private function that describes the data file to `loadFile` and `saveFile`, is not exported. Each copy is read once per load.

## Out of scope
Choosing the storage, retrying, locking, deleting Claude's copy (the person deletes the file), counting what Qwen's or Gemini's copy brought.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { AgentName } from './workTypes.ts'

export const DATA_FILE = 'planner.json'
=======
import type { AgentName } from './workTypes.ts'
import { mergeChanges } from './copyMerge.ts'

export const DATA_FILE = 'planner.json'
>>>>>>> REPLACE
<<<<<<< SEARCH
export const CLAUDE_FILE = 'planner-claude.json'

async function readCopy(
=======
export const CLAUDE_FILE = 'planner-claude.json'

/** The data with every agent's copy merged in, and how many records Claude's copy brought; `claude` is null when Claude's copy was not merged in. */
export interface Loaded { data: PlannerData; claude: number | null }

async function readCopy(
>>>>>>> REPLACE
<<<<<<< SEARCH
export async function loadData(store: TextStore, now: Date): Promise<PlannerData> {
  const spec = plannerFile(now)
  const data = await loadFile(store, spec)
  const copies = (await Promise.all(COPY_AGENTS.map((a) => readCopy(store, copyFile(a))))).filter((t): t is string => t !== null)
  if (copies.length === 0) return data
  // Each agent's copy brings tasks, lists, areas, plans and custom fields, never decisions;
  // the settings and Ben's decisions stay the person's own.
  const copySpec = { ...spec, parse: (text: string) => copyOnly(parseJson(text)) }
  return keepDecisions({ ...mergeShared(copySpec, data, copies), ...ownParts(data) }, data)
}
=======
/** How many records Claude's copy alone brings to `data`, or null when there is none or it cannot be read. */
function claudeCount(data: PlannerData, text: string | null): number | null {
  if (text === null) return null
  try {
    return mergeChanges(data, mergeData(data, copyOnly(parseJson(text))))
  } catch {
    return null
  }
}

export async function loadCounted(store: TextStore, now: Date): Promise<Loaded> {
  const spec = plannerFile(now)
  const data = await loadFile(store, spec)
  const texts = await Promise.all(COPY_AGENTS.map((a) => readCopy(store, copyFile(a))))
  const claude = claudeCount(data, texts[COPY_AGENTS.indexOf('claude')] ?? null)
  const copies = texts.filter((t): t is string => t !== null)
  if (copies.length === 0) return { data, claude }
  // Each agent's copy brings tasks, lists, areas, plans and custom fields, never decisions;
  // the settings and Ben's decisions stay the person's own.
  const copySpec = { ...spec, parse: (text: string) => copyOnly(parseJson(text)) }
  return { data: keepDecisions({ ...mergeShared(copySpec, data, copies), ...ownParts(data) }, data), claude }
}

export async function loadData(store: TextStore, now: Date): Promise<PlannerData> {
  return (await loadCounted(store, now)).data
}
>>>>>>> REPLACE
```
