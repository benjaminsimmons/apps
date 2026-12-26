import type { TextStore } from '../shared/storage.ts'
import { mergeShared, saveFile, type DataFile } from '../shared/persist.ts'
import { oldName } from '../shared/oldNames.ts'
import { RetirementError, emptyRetirement, type RetirementData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'

export const DATA_FILE = 'retirement.json'
/** Where an unreadable file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'retirement.unreadable.json'
export const SAVE_BLOCKED = 'Your saved scenarios could not be read, so Retirement planner has not saved over them. Restore a backup from Import and export.'

const RETIREMENT_FILE: DataFile<RetirementData> = {
  file: DATA_FILE, unreadableFile: UNREADABLE_FILE, empty: emptyRetirement, parse: parseJson, serialise: exportJson, merge: mergeData,
  blocked: () => new RetirementError(SAVE_BLOCKED),
}

/**
 * The saved scenarios. Those saved under the file's old name are copied to the new one the first time. The old file is
 * still read after that, and merged in, because an older version of the app open on another device goes on saving to it.
 */
export async function loadData(store: TextStore): Promise<RetirementData> {
  const text = await store.read(DATA_FILE)
  const old = await store.read(oldName(DATA_FILE) ?? '').catch((e: unknown) => { if (text === null) throw e; return null })
  if (text !== null) return mergeShared(RETIREMENT_FILE, parseJson(text), old === null ? [] : [old])
  if (old === null) return emptyRetirement()
  const data = parseJson(old)
  await store.write(DATA_FILE, exportJson(data))
  return data
}

export function saveData(store: TextStore, data: RetirementData, replaceUnreadable = false): Promise<RetirementData> {
  return saveFile(store, RETIREMENT_FILE, data, replaceUnreadable)
}
