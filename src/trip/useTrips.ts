import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { systemClock, type Saving } from '../shared/useSavedData.ts'
import { useSharedData, type Watch } from '../shared/useSharedData.ts'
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
  /** When the other people's copies were last merged in; null before the first time, and always without `others`. */
  syncedAt: Date | null
  /** Saves what is waiting, then merges the other people's copies in straight away. */
  syncNow(): void
}

export const LOAD_FAILED = 'Your saved trips could not be read. Restore a backup from Import and export.'

const SAVING: Saving<TripData> = {
  file: DATA_FILE, parse: parseJson, serialise: exportJson,
  empty: emptyTrips, load: loadData, save: saveData, merge: mergeData, errorType: TripError, loadFailed: LOAD_FAILED,
}

/** Trip planner's data, loaded from `store` and saved after every change, with other people's shared copies merged in. */
export function useTrips(store: TextStore, clock: () => Date = systemClock, others?: () => Promise<string[]>, watch?: Watch): TripsApi {
  const { data, loaded, message, saveState, run, clearMessage, syncedAt, syncNow } = useSharedData(store, SAVING, clock, others, watch)
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, syncedAt, syncNow }
}
