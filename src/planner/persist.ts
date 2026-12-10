import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'
import { emptyData } from './lists.ts'
import { parseJson, exportJson, mergeData } from './transfer.ts'

export const DATA_FILE = 'planner.json'

export async function loadData(store: TextStore, now: Date): Promise<PlannerData> {
  const text = await store.read(DATA_FILE)
  if (text === null) {
    return emptyData(now)
  }
  return parseJson(text)
}

export const UNREADABLE_FILE = 'planner.unreadable.json'
export const SAVE_BLOCKED = 'Your saved tasks could not be read, so Planner has not saved over them. Restore a backup from Import and export to replace them.'

export async function saveData(store: TextStore, data: PlannerData, replaceUnreadable = false): Promise<PlannerData> {
  const text = await store.read(DATA_FILE)
  if (text === null) {
    // No existing file, just write the new data
    await store.write(DATA_FILE, exportJson(data))
    return data
  }
  
  try {
    // Try to parse the existing file
    const stored = parseJson(text)
    // Merge and save
    const merged = mergeData(data, stored)
    await store.write(DATA_FILE, exportJson(merged))
    return merged
  } catch {
    // If we can't read the existing file, we must not overwrite it
    if (!replaceUnreadable) {
      throw new Error(SAVE_BLOCKED)
    }
    // If replaceUnreadable is true, first save the unreadable text to UNREADABLE_FILE
    await store.write(UNREADABLE_FILE, text)
    // Then write the new data
    await store.write(DATA_FILE, exportJson(data))
    return data
  }
}
