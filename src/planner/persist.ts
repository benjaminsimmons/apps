import type { TextStore } from '../shared/storage.ts'
import { loadFile, mergeShared, saveFile, type DataFile } from '../shared/persist.ts'
import type { PlannerData } from './types.ts'
import { emptyData, PlannerError } from './lists.ts'
import { exportJson, mergeData, ownParts, parseJson } from './transfer.ts'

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
  // Claude's copy brings tasks, lists, areas, plans and custom fields; the settings stay the person's own.
  return claude === null ? data : { ...mergeShared(spec, data, [claude]), ...ownParts(data) }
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
