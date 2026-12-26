import type { TextStore } from '../shared/storage.ts'
import { loadFile, saveFile, type DataFile } from '../shared/persist.ts'
import { RetirementError, emptyRetirement, type RetirementData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'

export const DATA_FILE = 'budget.json'
/** Where an unreadable file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'budget.unreadable.json'
export const SAVE_BLOCKED = 'Your saved scenarios could not be read, so Retirement planner has not saved over them. Restore a backup from Import and export.'

const RETIREMENT_FILE: DataFile<RetirementData> = {
  file: DATA_FILE, unreadableFile: UNREADABLE_FILE, empty: emptyRetirement, parse: parseJson, serialise: exportJson, merge: mergeData,
  blocked: () => new RetirementError(SAVE_BLOCKED),
}

export function loadData(store: TextStore): Promise<RetirementData> {
  return loadFile(store, RETIREMENT_FILE)
}

export function saveData(store: TextStore, data: RetirementData, replaceUnreadable = false): Promise<RetirementData> {
  return saveFile(store, RETIREMENT_FILE, data, replaceUnreadable)
}
