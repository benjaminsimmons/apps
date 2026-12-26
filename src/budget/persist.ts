import type { TextStore } from '../shared/storage.ts'
import { loadFile, saveFile, type DataFile } from '../shared/persist.ts'
import { BudgetError, emptyBudget, type BudgetData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'

export const DATA_FILE = 'budget.json'
/** Where an unreadable file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'budget.unreadable.json'
export const SAVE_BLOCKED = 'Your saved scenarios could not be read, so Retirement planner has not saved over them. Restore a backup from Import and export.'

const BUDGET_FILE: DataFile<BudgetData> = {
  file: DATA_FILE, unreadableFile: UNREADABLE_FILE, empty: emptyBudget, parse: parseJson, serialise: exportJson, merge: mergeData,
  blocked: () => new BudgetError(SAVE_BLOCKED),
}

export function loadData(store: TextStore): Promise<BudgetData> {
  return loadFile(store, BUDGET_FILE)
}

export function saveData(store: TextStore, data: BudgetData, replaceUnreadable = false): Promise<BudgetData> {
  return saveFile(store, BUDGET_FILE, data, replaceUnreadable)
}
