import { touch } from '../shared/records.ts'
import { isValidDate } from '../shared/dates.ts'
import { ExerciseError } from './types.ts'
import { NO_EXERCISE } from './library.ts'
import type { Amounts, DateString, ExerciseData } from './types.ts'

/** What the log form gives. */
export interface LogInput {
  date: DateString
  exerciseId: string
  sets: Amounts[]
}

export const LOG_DATE = 'Pick the day you did it.'
export const LOG_AMOUNT = 'Each number must be above 0.'
export const LOG_NO_SETS = 'Fill in at least one set.'
export const NO_LOG = 'That entry no longer exists.'

export function addLog(data: ExerciseData, input: LogInput, now: Date, id: string): ExerciseData {
  if (!isValidDate(input.date)) {
    throw new ExerciseError(LOG_DATE)
  }

  const exercise = data.exercises.find(e => e.id === input.exerciseId && !e.deleted)
  if (!exercise) {
    throw new ExerciseError(NO_EXERCISE)
  }

  const type = data.types.find(t => t.id === exercise.typeId && !t.deleted)
  if (!type) {
    throw new ExerciseError(LOG_NO_SETS)
  }

  const cleanedSets: Amounts[] = []
  for (const set of input.sets) {
    const cleanedSet: Amounts = {}
    let hasValues = false
    
    for (const measure of type.measures) {
      const value = set[measure]
      if (value === undefined) continue
      
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        throw new ExerciseError(LOG_AMOUNT)
      }
      
      cleanedSet[measure] = value
      hasValues = true
    }
    
    if (hasValues) {
      cleanedSets.push(cleanedSet)
    }
  }

  if (cleanedSets.length === 0) {
    throw new ExerciseError(LOG_NO_SETS)
  }

  const newLog = {
    id,
    date: input.date,
    exerciseId: input.exerciseId,
    sets: cleanedSets,
    updatedAt: now.toISOString(),
  }

  return {
    ...data,
    logs: [...data.logs, newLog],
  }
}

export function deleteLog(data: ExerciseData, id: string, now: Date): ExerciseData {
  const index = data.logs.findIndex(log => log.id === id)
  if (index === -1 || data.logs[index].deleted) {
    throw new ExerciseError(NO_LOG)
  }

  const entry = data.logs[index]
  const updatedEntry = { ...entry, deleted: true }
  const touchedEntry = touch(updatedEntry, now)

  return {
    ...data,
    logs: data.logs.map((log, i) => i === index ? touchedEntry : log),
  }
}
