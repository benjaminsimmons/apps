import type { TextStore } from '../shared/storage.ts'
import { loadFile, saveFile, type DataFile } from '../shared/persist.ts'
import { emptyTrips, TripError, type TripData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'

export const DATA_FILE = 'trip.json'
/** Where an unreadable trips file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'trip.unreadable.json'
export const SAVE_BLOCKED = 'Your saved trips could not be read, so Trip planner has not saved over them. Restore a backup from Import and export.'

const TRIP_FILE: DataFile<TripData> = {
  file: DATA_FILE,
  unreadableFile: UNREADABLE_FILE,
  empty: emptyTrips,
  parse: parseJson,
  serialise: exportJson,
  merge: mergeData,
  blocked: () => new TripError(SAVE_BLOCKED),
}

export function loadData(store: TextStore): Promise<TripData> {
  return loadFile(store, TRIP_FILE)
}

export function saveData(store: TextStore, data: TripData, replaceUnreadable = false): Promise<TripData> {
  return saveFile(store, TRIP_FILE, data, replaceUnreadable)
}
