import { mergeRecords } from '../shared/records.ts'
import type { ExerciseData, ExerciseType, Exercise, Plan, LogEntry } from './types.ts'
import { MEASURES, WEEKDAYS, ExerciseError } from './types.ts'
import type { SavedPage } from '../shared/savedPages.ts'
import { isSavedPage } from '../shared/savedPages.ts'

export const BAD_BACKUP = 'This file is not an Exercise planner backup.'

function isLink(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false
  const link = value as Record<string, unknown>
  return typeof link.url === 'string' && (link.name === undefined || typeof link.name === 'string')
}

export function exportJson(data: ExerciseData): string {
  return JSON.stringify(data, null, 2)
}

export function parseJson(text: string): ExerciseData {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new ExerciseError(BAD_BACKUP)
  }

  if (typeof parsed !== 'object' || parsed === null) {
    throw new ExerciseError(BAD_BACKUP)
  }
  
  const obj = parsed as Record<string, unknown>
  
  if (obj.version !== 1) {
    throw new ExerciseError(BAD_BACKUP)
  }
  
  if (!Array.isArray(obj.types)) {
    throw new ExerciseError(BAD_BACKUP)
  }
  
  if (!Array.isArray(obj.exercises)) {
    throw new ExerciseError(BAD_BACKUP)
  }
  
  if (!Array.isArray(obj.plans)) {
    throw new ExerciseError(BAD_BACKUP)
  }
  
  if (!Array.isArray(obj.logs)) {
    throw new ExerciseError(BAD_BACKUP)
  }

  // Validate types
  for (const type of obj.types) {
    if (typeof type !== 'object' || type === null) {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    const t = type as Record<string, unknown>
    
    if (typeof t.id !== 'string' || typeof t.updatedAt !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (t.deleted !== undefined && typeof t.deleted !== 'boolean') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (typeof t.name !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (!Array.isArray(t.measures)) {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    for (const measure of t.measures) {
      if (typeof measure !== 'string' || !MEASURES.some(m => m === measure)) {
        throw new ExerciseError(BAD_BACKUP)
      }
    }
  }
  
  // Validate exercises
  for (const exercise of obj.exercises) {
    if (typeof exercise !== 'object' || exercise === null) {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    const e = exercise as Record<string, unknown>
    
    if (typeof e.id !== 'string' || typeof e.updatedAt !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (e.deleted !== undefined && typeof e.deleted !== 'boolean') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (typeof e.name !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (typeof e.typeId !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (typeof e.howTo !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (e.equipment !== undefined && typeof e.equipment !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (e.muscles !== undefined && (!Array.isArray(e.muscles) || !e.muscles.every(m => typeof m === 'string'))) {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (e.links !== undefined && (!Array.isArray(e.links) || !e.links.every(isLink))) {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (e.videoUrl !== undefined && typeof e.videoUrl !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (e.notes !== undefined && typeof e.notes !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
  }
  
  // Validate plans
  for (const plan of obj.plans) {
    if (typeof plan !== 'object' || plan === null) {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    const p = plan as Record<string, unknown>
    
    if (typeof p.id !== 'string' || typeof p.updatedAt !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (p.deleted !== undefined && typeof p.deleted !== 'boolean') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (typeof p.name !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (typeof p.active !== 'boolean') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (!Array.isArray(p.items)) {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    for (const item of p.items) {
      if (typeof item !== 'object' || item === null) {
        throw new ExerciseError(BAD_BACKUP)
      }
      
      const i = item as Record<string, unknown>
      
      if (typeof i.id !== 'string') {
        throw new ExerciseError(BAD_BACKUP)
      }
      
      if (typeof i.exerciseId !== 'string') {
        throw new ExerciseError(BAD_BACKUP)
      }
      
      if (typeof i.day !== 'string' || !WEEKDAYS.some(d => d === i.day)) {
        throw new ExerciseError(BAD_BACKUP)
      }
      
      if (typeof i.sets !== 'number' || i.sets < 1 || i.sets > 20 || !Number.isInteger(i.sets)) {
        throw new ExerciseError(BAD_BACKUP)
      }
      
      if (typeof i.target !== 'object' || i.target === null || Array.isArray(i.target)) {
        throw new ExerciseError(BAD_BACKUP)
      }
      
      const target = i.target as Record<string, unknown>
      for (const [key, value] of Object.entries(target)) {
        if (!MEASURES.some(m => m === key)) {
          throw new ExerciseError(BAD_BACKUP)
        }
        if (typeof value !== 'number') {
          throw new ExerciseError(BAD_BACKUP)
        }
      }
    }
    
    if (p.goal !== undefined && typeof p.goal !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (p.start !== undefined && typeof p.start !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (p.prompt !== undefined && typeof p.prompt !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
  }
  
  // Validate logs
  for (const log of obj.logs) {
    if (typeof log !== 'object' || log === null) {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    const l = log as Record<string, unknown>
    
    if (typeof l.id !== 'string' || typeof l.updatedAt !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (l.deleted !== undefined && typeof l.deleted !== 'boolean') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (typeof l.date !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (typeof l.exerciseId !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (!Array.isArray(l.sets)) {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    for (const set of l.sets) {
      if (typeof set !== 'object' || set === null || Array.isArray(set)) {
        throw new ExerciseError(BAD_BACKUP)
      }
      
      const s = set as Record<string, unknown>
      for (const [key, value] of Object.entries(s)) {
        if (!MEASURES.some(m => m === key)) {
          throw new ExerciseError(BAD_BACKUP)
        }
        if (typeof value !== 'number') {
          throw new ExerciseError(BAD_BACKUP)
        }
      }
    }
    
    if (l.effort !== undefined && (typeof l.effort !== 'number' || l.effort < 1 || l.effort > 10 || !Number.isInteger(l.effort))) {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    if (l.notes !== undefined && typeof l.notes !== 'string') {
      throw new ExerciseError(BAD_BACKUP)
    }
  }

  // Validate pages if present
  if (obj.pages !== undefined) {
    if (!Array.isArray(obj.pages)) {
      throw new ExerciseError(BAD_BACKUP)
    }
    
    for (const page of obj.pages) {
      if (!isSavedPage(page)) {
        throw new ExerciseError(BAD_BACKUP)
      }
    }
  }
  
  const data: ExerciseData = {
    version: 1,
    types: obj.types as ExerciseType[],
    exercises: obj.exercises as Exercise[],
    plans: obj.plans as Plan[],
    logs: obj.logs as LogEntry[]
  }

  if (obj.pages !== undefined) {
    data.pages = obj.pages as SavedPage[]
  }
  
  return data
}

export function mergeData(mine: ExerciseData, theirs: ExerciseData): ExerciseData {
  const result: ExerciseData = {
    version: 1,
    types: mergeRecords(mine.types, theirs.types),
    exercises: mergeRecords(mine.exercises, theirs.exercises),
    plans: mergeRecords(mine.plans, theirs.plans),
    logs: mergeRecords(mine.logs, theirs.logs)
  }

  if (mine.pages !== undefined || theirs.pages !== undefined) {
    result.pages = mergeRecords(mine.pages ?? [], theirs.pages ?? [])
  }
  
  return result
}
