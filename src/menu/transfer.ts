import type { MenuData } from './types.ts'
import { MenuError } from './types.ts'
import { mergeRecords } from '../shared/records.ts'

export const BAD_BACKUP = 'This file is not a Menu planner backup.'

export function exportJson(data: MenuData): string {
  return JSON.stringify(data, null, 2)
}

export function parseJson(text: string): MenuData {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new MenuError(BAD_BACKUP)
  }
  
  if (typeof parsed !== 'object' || parsed === null) {
    throw new MenuError(BAD_BACKUP)
  }
  
  const obj = parsed as Record<string, unknown>
  
  if (obj.version !== 1) {
    throw new MenuError(BAD_BACKUP)
  }
  
  if (!Array.isArray(obj.meals)) {
    throw new MenuError(BAD_BACKUP)
  }
  
  if (!Array.isArray(obj.weeks)) {
    throw new MenuError(BAD_BACKUP)
  }
  
  // Validate meals
  for (const meal of obj.meals) {
    if (typeof meal !== 'object' || meal === null) {
      throw new MenuError(BAD_BACKUP)
    }
    
    const m = meal as Record<string, unknown>
    
    if (typeof m.id !== 'string') {
      throw new MenuError(BAD_BACKUP)
    }
    
    if (typeof m.name !== 'string') {
      throw new MenuError(BAD_BACKUP)
    }
    
    if (typeof m.updatedAt !== 'string') {
      throw new MenuError(BAD_BACKUP)
    }
    
    if (m.deleted !== undefined && typeof m.deleted !== 'boolean') {
      throw new MenuError(BAD_BACKUP)
    }
    
    if (!Array.isArray(m.ingredients)) {
      throw new MenuError(BAD_BACKUP)
    }
    
    for (const ingredient of m.ingredients) {
      if (typeof ingredient !== 'object' || ingredient === null) {
        throw new MenuError(BAD_BACKUP)
      }
      
      const i = ingredient as Record<string, unknown>
      
      if (typeof i.id !== 'string') {
        throw new MenuError(BAD_BACKUP)
      }
      
      if (typeof i.name !== 'string') {
        throw new MenuError(BAD_BACKUP)
      }
      
      if (typeof i.amount !== 'string') {
        throw new MenuError(BAD_BACKUP)
      }
      
      if (typeof i.shop !== 'string') {
        throw new MenuError(BAD_BACKUP)
      }
      
      if (typeof i.aisle !== 'string') {
        throw new MenuError(BAD_BACKUP)
      }
      
      // Check that aisle is valid
      const isValidAisle = ['veg', 'bakery', 'meat', 'fish', 'dairy', 'pantry', 'frozen', 'other'].some(a => a === i.aisle)
      if (!isValidAisle) {
        throw new MenuError(BAD_BACKUP)
      }
    }
  }
  
  // Validate weeks
  for (const week of obj.weeks) {
    if (typeof week !== 'object' || week === null) {
      throw new MenuError(BAD_BACKUP)
    }
    
    const w = week as Record<string, unknown>
    
    if (typeof w.id !== 'string') {
      throw new MenuError(BAD_BACKUP)
    }
    
    if (typeof w.start !== 'string') {
      throw new MenuError(BAD_BACKUP)
    }
    
    if (typeof w.updatedAt !== 'string') {
      throw new MenuError(BAD_BACKUP)
    }
    
    if (w.deleted !== undefined && typeof w.deleted !== 'boolean') {
      throw new MenuError(BAD_BACKUP)
    }
    
    if (!Array.isArray(w.mealIds)) {
      throw new MenuError(BAD_BACKUP)
    }
    
    for (const id of w.mealIds) {
      if (typeof id !== 'string') {
        throw new MenuError(BAD_BACKUP)
      }
    }
    
    if (w.bestBefore === null || Array.isArray(w.bestBefore)) {
      throw new MenuError(BAD_BACKUP)
    }
    
    if (typeof w.bestBefore !== 'object') {
      throw new MenuError(BAD_BACKUP)
    }
    
    const bestBefore = w.bestBefore as Record<string, unknown>
    for (const key in bestBefore) {
      if (typeof bestBefore[key] !== 'string') {
        throw new MenuError(BAD_BACKUP)
      }
    }
    
    if (typeof w.byHand !== 'boolean') {
      throw new MenuError(BAD_BACKUP)
    }
  }
  
  return {
    version: 1,
    meals: obj.meals as MenuData['meals'],
    weeks: obj.weeks as MenuData['weeks']
  }
}

export function mergeData(mine: MenuData, theirs: MenuData): MenuData {
  return {
    version: 1,
    meals: mergeRecords(mine.meals, theirs.meals),
    weeks: mergeRecords(mine.weeks, theirs.weeks)
  }
}
