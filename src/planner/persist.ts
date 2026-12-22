import type { TextStore } from '../shared/storage.ts'
import { loadFile, mergeShared, saveFile, type DataFile } from '../shared/persist.ts'
import type { PlannerData } from './types.ts'
import { emptyData, PlannerError } from './lists.ts'
import { exportJson, mergeData, ownParts, parseJson } from './transfer.ts'
import { COPY_AGENTS, copyFile, copyOnly, keepDecisions } from './agentCopies.ts'
import type { AgentName } from './workTypes.ts'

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

async function readCopy(store: TextStore, file: string): Promise<string | null> {
  try {
    return await store.read(file)
  } catch {
    return null
  }
}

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
