import type { TextStore } from '../shared/storage.ts'
import { loadFile, saveFile, type DataFile } from '../shared/persist.ts'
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

export function loadData(store: TextStore, now: Date): Promise<PlannerData> {
  return loadFile(store, plannerFile(now))
}

export function saveData(store: TextStore, data: PlannerData, replaceUnreadable = false): Promise<PlannerData> {
  return saveFile(store, plannerFile(new Date()), data, replaceUnreadable)
}
