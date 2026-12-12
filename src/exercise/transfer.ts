import type { ExerciseData, ExerciseType, Exercise, Plan, LogEntry, Measure, Weekday } from './types.ts'
import { mergeRecords } from '../shared/records.ts'
import { MEASURES, WEEKDAYS, ExerciseError } from '../exercise/types.ts'

export const BAD_BACKUP = 'This file is not an Exercise planner backup.'

export function exportJson(data: ExerciseData): string {
  return JSON.stringify(data, null, 2)
}

function isValidMeasure(measure: unknown): measure is Measure {
  return typeof measure === 'string' && MEASURES.some(m => m === measure)
}

function isValidWeekday(day: unknown): day is Weekday {
  return typeof day === 'string' && WEEKDAYS.some(d => d === day)
}

function isValidAmounts(amounts: unknown): amounts is Record<string, number> {
  if (amounts === null || Array.isArray(amounts) || typeof amounts !== 'object') {
    return false
  }
  
  for (const [key, value] of Object.entries(amounts)) {
    if (!isValidMeasure(key)) {
      return false
    }
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      return false
    }
  }
  
  return true
}

function isValidType(type: unknown): type is ExerciseType {
  if (typeof type !== 'object' || type === null) {
    return false
  }
  
  const t = type as Record<string, unknown>
  
  if (typeof t.id !== 'string' || typeof t.name !== 'string' || !Array.isArray(t.measures)) {
    return false
  }
  
  if (t.deleted !== undefined && typeof t.deleted !== 'boolean') {
    return false
  }
  
  if (typeof t.updatedAt !== 'string') {
    return false
  }
  
  for (const measure of t.measures) {
    if (!isValidMeasure(measure)) {
      return false
    }
  }
  
  return true
}

function isValidExercise(exercise: unknown): exercise is Exercise {
  if (typeof exercise !== 'object' || exercise === null) {
    return false
  }
  
  const e = exercise as Record<string, unknown>
  
  if (typeof e.id !== 'string' || typeof e.name !== 'string' || typeof e.typeId !== 'string' || typeof e.howTo !== 'string') {
    return false
  }
  
  if (e.deleted !== undefined && typeof e.deleted !== 'boolean') {
    return false
  }
  
  if (typeof e.updatedAt !== 'string') {
    return false
  }
  
  return true
}

function isValidPlanItem(item: unknown): item is { id: string; day: string; exerciseId: string; sets: number; target: Record<string, number> } {
  if (typeof item !== 'object' || item === null) {
    return false
  }
  
  const i = item as Record<string, unknown>
  
  if (typeof i.id !== 'string' || typeof i.exerciseId !== 'string' || typeof i.day !== 'string') {
    return false
  }
  
  if (!isValidWeekday(i.day)) {
    return false
  }
  
  if (typeof i.sets !== 'number' || i.sets < 1 || i.sets > 20 || !Number.isInteger(i.sets)) {
    return false
  }
  
  if (!isValidAmounts(i.target)) {
    return false
  }
  
  if (i.deleted !== undefined && typeof i.deleted !== 'boolean') {
    return false
  }
  
  return true
}

function isValidPlan(plan: unknown): plan is Plan {
  if (typeof plan !== 'object' || plan === null) {
    return false
  }
  
  const p = plan as Record<string, unknown>
  
  if (typeof p.id !== 'string' || typeof p.name !== 'string' || typeof p.active !== 'boolean' || !Array.isArray(p.items)) {
    return false
  }
  
  if (p.deleted !== undefined && typeof p.deleted !== 'boolean') {
    return false
  }
  
  if (typeof p.updatedAt !== 'string') {
    return false
  }
  
  for (const item of p.items) {
    if (!isValidPlanItem(item)) {
      return false
    }
  }
  
  return true
}

function isValidLogEntry(log: unknown): log is LogEntry {
  if (typeof log !== 'object' || log === null) {
    return false
  }
  
  const l = log as Record<string, unknown>
  
  if (typeof l.id !== 'string' || typeof l.date !== 'string' || typeof l.exerciseId !== 'string' || !Array.isArray(l.sets)) {
    return false
  }
  
  if (l.deleted !== undefined && typeof l.deleted !== 'boolean') {
    return false
  }
  
  if (typeof l.updatedAt !== 'string') {
    return false
  }
  
  for (const set of l.sets) {
    if (!isValidAmounts(set)) {
      return false
    }
  }
  
  return true
}

function isValidData(data: unknown): data is ExerciseData {
  if (typeof data !== 'object' || data === null) {
    return false
  }
  
  const d = data as Record<string, unknown>
  
  if (d.version !== 1 || !Array.isArray(d.types) || !Array.isArray(d.exercises) || !Array.isArray(d.plans) || !Array.isArray(d.logs)) {
    return false
  }
  
  for (const type of d.types) {
    if (!isValidType(type)) {
      return false
    }
  }
  
  for (const exercise of d.exercises) {
    if (!isValidExercise(exercise)) {
      return false
    }
  }
  
  for (const plan of d.plans) {
    if (!isValidPlan(plan)) {
      return false
    }
  }
  
  for (const log of d.logs) {
    if (!isValidLogEntry(log)) {
      return false
    }
  }
  
  return true
}

export function parseJson(text: string): ExerciseData {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new ExerciseError(BAD_BACKUP)
  }
  
  if (!isValidData(parsed)) {
    throw new ExerciseError(BAD_BACKUP)
  }
  
  return {
    version: 1,
    types: parsed.types as ExerciseType[],
    exercises: parsed.exercises as Exercise[],
    plans: parsed.plans as Plan[],
    logs: parsed.logs as LogEntry[],
  }
}

export function mergeData(mine: ExerciseData, theirs: ExerciseData): ExerciseData {
  return {
    version: 1,
    types: mergeRecords(mine.types, theirs.types),
    exercises: mergeRecords(mine.exercises, theirs.exercises),
    plans: mergeRecords(mine.plans, theirs.plans),
    logs: mergeRecords(mine.logs, theirs.logs),
  }
}
