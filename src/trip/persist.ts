import type { TextStore } from '../shared/storage.ts'
import type { TripData } from './types.ts'
import { emptyTrips, TripError } from './types.ts'
import { exportJson, parseJson, mergeData } from './transfer.ts'

export const DATA_FILE = 'trip.json'
/** Where an unreadable trips file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'trip.unreadable.json'
export const SAVE_BLOCKED = 'Your saved trips could not be read, so Trip planner has not saved over them. Restore a backup from Import and export.'

export async function loadData(store: TextStore): Promise<TripData> {
  const text = await store.read(DATA_FILE)
  if (text === null) {
    return emptyTrips()
  }
  return parseJson(text)
}

export async function saveData(store: TextStore, data: TripData, replaceUnreadable = false): Promise<TripData> {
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
    if (!replaceUnreadable) {
      throw new TripError(SAVE_BLOCKED)
    }
    // Save the unreadable text to UNREADABLE_FILE first
    await store.write(UNREADABLE_FILE, text)
    // Then write the new data to DATA_FILE
    await store.write(DATA_FILE, exportJson(data))
    return data
  }
}
