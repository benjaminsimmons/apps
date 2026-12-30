import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { systemClock, type Saving } from '../shared/useSavedData.ts'
import type { SharingApi } from '../shared/sharing.ts'
import { useSharedData, type Watch } from '../shared/useSharedData.ts'
import type { ShareState } from '../shared/useSharing.ts'
import { ExerciseError, emptyExerciseData } from './types.ts'
import type { DateString, ExerciseData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'
import { DATA_FILE, loadData, saveData } from './persist.ts'
import { SHARE_PLANS } from './sharePlans.ts'

export { systemClock }

export type Change = (data: ExerciseData, now: Date) => ExerciseData

export interface ExerciseApi {
  data: ExerciseData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  /** With `replaceUnreadable` true, this change's save may replace an exercise file that could not be read (restore uses it). */
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
  /** When the other people's changes were last brought in; null before the first time, and always without sharing. */
  syncedAt: Date | null
  /** Saves what is waiting, then brings the other people's changes in straight away. */
  syncNow(): void
  /** Sharing with other people; null when nothing can be shared. */
  share: ShareState | null
}

export const LOAD_FAILED = 'Your saved exercise plans could not be read. Restore a backup from Import and export.'

export const EXERCISE_SAVING: Saving<ExerciseData> = {
  file: DATA_FILE, parse: parseJson, serialise: exportJson,
  empty: emptyExerciseData, load: loadData, save: saveData, merge: mergeData, errorType: ExerciseError, loadFailed: LOAD_FAILED,
}

/** Exercise planner's data, loaded from `store` and saved after every change, with what other people share brought in. */
export function useExercise(store: TextStore, clock: () => Date = systemClock, sharing?: SharingApi | null, watch?: Watch): ExerciseApi {
  const { data, loaded, message, saveState, run, clearMessage, syncedAt, syncNow, share } = useSharedData(store, EXERCISE_SAVING, SHARE_PLANS, clock, sharing, watch)
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, syncedAt, syncNow, share }
}
