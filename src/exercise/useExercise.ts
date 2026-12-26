import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import { todayString } from '../shared/dates.ts'
import { systemClock, useSavedData, type Saving } from '../shared/useSavedData.ts'
import { ExerciseError, emptyExerciseData } from './types.ts'
import type { DateString, ExerciseData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'
import { DATA_FILE, loadData, saveData } from './persist.ts'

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
}

export const LOAD_FAILED = 'Your saved exercise plans could not be read. Restore a backup from Import and export.'

const SAVING: Saving<ExerciseData> = {
  file: DATA_FILE, parse: parseJson, serialise: exportJson,
  empty: emptyExerciseData, load: loadData, save: saveData, merge: mergeData, errorType: ExerciseError, loadFailed: LOAD_FAILED,
}

/** Exercise planner's data, loaded from `store` and saved after every change. */
export function useExercise(store: TextStore, clock: () => Date = systemClock): ExerciseApi {
  const { data, loaded, message, saveState, run, clearMessage } = useSavedData(store, SAVING, clock)
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage }
}
