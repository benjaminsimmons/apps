import type { TextStore } from '../shared/storage.ts'
import { loadFile, mergeShared, saveFile, type DataFile } from '../shared/persist.ts'
import type { PlannerData } from './types.ts'
import { emptyData, PlannerError } from './lists.ts'
import { exportJson, mergeData, ownParts, parseJson } from './transfer.ts'
import { CLOUD_FILE, COPY_AGENTS, copyFile, copyOnly, keepDecisions } from './agentCopies.ts'
import type { AgentName } from './workTypes.ts'
import { mergeChanges } from './copyMerge.ts'

export const DATA_FILE = 'planner.json'
export const UNREADABLE_FILE = 'planner.unreadable.json'
export const SAVE_BLOCKED = 'Your saved tasks could not be read, so Planner has not saved over them. Restore a backup from Import and export in Planner to replace them.'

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

/** The data with every agent's copy merged in, and how many records Claude's copy brought; `claude` is null when Claude's copy was not merged in.
 * `unsaved` is true when the copies brought something the person's own file does not hold yet. */
export interface Loaded { data: PlannerData; claude: number | null; unsaved: boolean }

async function readCopy(store: TextStore, file: string): Promise<string | null> {
  try {
    return await store.read(file)
  } catch {
    return null
  }
}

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
  // With no file of the person's own there is nothing to bring up to date: one is made only when they change something.
  let missing = false
  const data = await loadFile(store, { ...spec, empty: () => { missing = true; return spec.empty() } })
  const texts = await Promise.all(COPY_AGENTS.map((a) => readCopy(store, copyFile(a))))
  const claude = claudeCount(data, texts[COPY_AGENTS.indexOf('claude')] ?? null)
  // The cloud session's copy, served by the store `cloudStore` wraps in; any other store has none.
  const copies = [...texts, await readCopy(store, CLOUD_FILE)].filter((t): t is string => t !== null)
  if (copies.length === 0) return { data, claude, unsaved: false }
  // Each agent's copy brings tasks, lists, areas, plans and custom fields, never decisions;
  // the settings and Ben's decisions stay the person's own.
  const copySpec = { ...spec, parse: (text: string) => copyOnly(parseJson(text)) }
  const merged = keepDecisions({ ...mergeShared(copySpec, data, copies), ...ownParts(data) }, data)
  return { data: merged, claude, unsaved: !missing && mergeChanges(data, merged) > 0 }
}

export async function loadData(store: TextStore, now: Date): Promise<PlannerData> {
  return (await loadCounted(store, now)).data
}

/** True when the agent's copy is there. */
export async function hasCopy(store: TextStore, agent: AgentName): Promise<boolean> {
  return (await readCopy(store, copyFile(agent))) !== null
}

/** Makes the agent's copy from the data, without Ben's decisions or the agent settings, unless it is already there. */
export async function startCopy(store: TextStore, data: PlannerData, agent: AgentName): Promise<void> {
  if ((await store.read(copyFile(agent))) === null) await store.write(copyFile(agent), exportJson(copyOnly(data)))
}

export function saveData(store: TextStore, data: PlannerData, replaceUnreadable = false): Promise<PlannerData> {
  return saveFile(store, plannerFile(new Date()), data, replaceUnreadable)
}
