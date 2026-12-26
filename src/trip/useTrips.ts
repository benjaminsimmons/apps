import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { systemClock, useSavedData, type Saving } from '../shared/useSavedData.ts'
import { TripError, emptyTrips } from './types.ts'
import type { DateString, TripData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'
import { DATA_FILE, loadData, saveData } from './persist.ts'

export { systemClock }

export type Change = (data: TripData, now: Date) => TripData

export interface TripsApi {
  data: TripData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  /** With `replaceUnreadable` true, this change's save may replace a trips file that could not be read (restore uses it). */
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
}

export const LOAD_FAILED = 'Your saved trips could not be read. Restore a backup from Import and export.'

const SAVING: Saving<TripData> = {
  file: DATA_FILE, parse: parseJson, serialise: exportJson,
  empty: emptyTrips, load: loadData, save: saveData, merge: mergeData, errorType: TripError, loadFailed: LOAD_FAILED,
}

/** Trip planner's data, loaded from `store` and saved after every change. */
export function useTrips(store: TextStore, clock: () => Date = systemClock): TripsApi {
  const { data, loaded, message, saveState, run, clearMessage } = useSavedData(store, SAVING, clock)
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage }
}
