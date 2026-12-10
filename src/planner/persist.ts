import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'
import { emptyData } from './lists.ts'
import { parseJson, exportJson, mergeData } from './transfer.ts'

export const DATA_FILE = 'planner.json'
export const SAVE_BLOCKED = 'Your saved tasks could not be read, so Planner has not saved over them. Download a backup from Import and export, then ask for help.'

export async function loadData(store: TextStore, now: Date): Promise<PlannerData> {
  const text = await store.read(DATA_FILE)
  if (text === null) {
    return emptyData(now)
  }
  return parseJson(text)
}

export async function saveData(store: TextStore, data: PlannerData): Promise<PlannerData> {
  const text = await store.read(DATA_FILE)
  if (text === null) {
    await store.write(DATA_FILE, exportJson(data))
    return data
  }
  
  try {
    const stored = parseJson(text)
    const merged = mergeData(data, stored)
    await store.write(DATA_FILE, exportJson(merged))
    return merged
  } catch {
    throw new Error(SAVE_BLOCKED)
  }
}
