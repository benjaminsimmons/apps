import type { TextStore } from '../shared/storage.ts'
import { loadFile, saveFile, type DataFile } from '../shared/persist.ts'
import { emptyExerciseData, ExerciseError, type ExerciseData } from './types.ts'
import { exportJson, mergeData, parseJson } from './transfer.ts'

export const DATA_FILE = 'exercise.json'
/** Where an unreadable exercise file is kept, unchanged, when a restored backup replaces it. */
export const UNREADABLE_FILE = 'exercise.unreadable.json'
export const SAVE_BLOCKED = 'Your saved exercise plans could not be read, so Exercise planner has not saved over them. Restore a backup from Import and export.'

const EXERCISE_FILE: DataFile<ExerciseData> = {
  file: DATA_FILE,
  unreadableFile: UNREADABLE_FILE,
  empty: emptyExerciseData,
  parse: parseJson,
  serialise: exportJson,
  merge: mergeData,
  blocked: () => new ExerciseError(SAVE_BLOCKED),
}

export function loadData(store: TextStore): Promise<ExerciseData> {
  return loadFile(store, EXERCISE_FILE)
}

export function saveData(store: TextStore, data: ExerciseData, replaceUnreadable = false): Promise<ExerciseData> {
  return saveFile(store, EXERCISE_FILE, data, replaceUnreadable)
}
