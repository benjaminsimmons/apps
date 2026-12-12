import { live, touch } from '../shared/records.ts'
import { isValidDate, todayString } from '../shared/dates.ts'
import { MenuError, WEEK_ID, WEEK_SIZE } from './types.ts'
import { NO_MEAL } from './meals.ts'
import { orderByBestBefore } from './order.ts'
import type { DateString, Meal, MenuData, Week } from './types.ts'

export const NO_WEEK = "Pick this week's meals first."
export const WEEK_FULL = 'Seven meals are picked already. Untick one first.'
export const WEEK_DATE = 'Pick the first day of the week.'
export const DATE_BAD = 'Enter the best-before date as a day, month and year.'

/** One best-before date to record. `key` is an ingredient key; `date` `''` removes the date. */
export interface DateEntry {
  key: string
  date: DateString
}

export function currentWeek(data: MenuData): Week | null {
  const week = data.weeks.find(w => w.id === WEEK_ID && !w.deleted)
  return week || null
}

export function weekMeals(data: MenuData): Meal[] {
  const week = currentWeek(data)
  if (!week) return []
  
  return week.mealIds
    .map(id => live(data.meals).find(m => m.id === id))
    .filter((m): m is Meal => !!m)
}

export function startWeek(data: MenuData, start: DateString, now: Date): MenuData {
  if (!isValidDate(start)) {
    throw new MenuError(WEEK_DATE)
  }
  
  const week: Week = {
    id: WEEK_ID,
    start,
    mealIds: [],
    bestBefore: {},
    byHand: false,
    updatedAt: now.toISOString()
  }
  
  const updatedWeeks = data.weeks.filter(w => w.id !== WEEK_ID).concat(week)
  
  return {
    ...data,
    weeks: updatedWeeks
  }
}

export function togglePick(data: MenuData, mealId: string, now: Date): MenuData {
  const meal = live(data.meals).find(m => m.id === mealId)
  if (!meal) {
    throw new MenuError(NO_MEAL)
  }
  
  const week = currentWeek(data)
  
  if (!week) {
    const newWeek: Week = {
      id: WEEK_ID,
      start: todayString(now),
      mealIds: [mealId],
      bestBefore: {},
      byHand: false,
      updatedAt: now.toISOString()
    }
    
    return {
      ...data,
      weeks: [...data.weeks, newWeek]
    }
  }
  
  const index = week.mealIds.indexOf(mealId)
  
  if (index !== -1) {
    // Remove the meal
    const updatedMealIds = week.mealIds.filter(id => id !== mealId)
    const updatedWeek = touch({ ...week, mealIds: updatedMealIds }, now)
    
    return {
      ...data,
      weeks: data.weeks.map(w => w.id === WEEK_ID ? updatedWeek : w)
    }
  } else {
    // Add the meal
    if (week.mealIds.length >= WEEK_SIZE) {
      throw new MenuError(WEEK_FULL)
    }
    
    const updatedMealIds = [...week.mealIds, mealId]
    const updatedWeek = touch({ ...week, mealIds: updatedMealIds }, now)
    
    return {
      ...data,
      weeks: data.weeks.map(w => w.id === WEEK_ID ? updatedWeek : w)
    }
  }
}

export function moveMeal(data: MenuData, mealId: string, step: -1 | 1, now: Date): MenuData {
  const week = currentWeek(data)
  if (!week) {
    throw new MenuError(NO_WEEK)
  }
  
  const index = week.mealIds.indexOf(mealId)
  if (index === -1) {
    throw new MenuError(NO_MEAL)
  }
  
  const targetIndex = index + step
  if (targetIndex < 0 || targetIndex >= week.mealIds.length) {
    return data
  }
  
  const updatedMealIds = [...week.mealIds]
  ;[updatedMealIds[index], updatedMealIds[targetIndex]] = [updatedMealIds[targetIndex], updatedMealIds[index]]
  
  const updatedWeek = touch({ ...week, mealIds: updatedMealIds, byHand: true }, now)
  
  return {
    ...data,
    weeks: data.weeks.map(w => w.id === WEEK_ID ? updatedWeek : w)
  }
}

export function recordDates(data: MenuData, entries: DateEntry[], now: Date): MenuData {
  const week = currentWeek(data)
  if (!week) {
    throw new MenuError(NO_WEEK)
  }
  
  // Validate all dates first
  for (const entry of entries) {
    if (entry.date !== '' && !isValidDate(entry.date)) {
      throw new MenuError(DATE_BAD)
    }
  }
  
  const newBestBefore = { ...week.bestBefore }
  
  for (const entry of entries) {
    if (entry.date === '') {
      delete newBestBefore[entry.key]
    } else {
      newBestBefore[entry.key] = entry.date
    }
  }
  
  let updatedWeek = touch({ ...week, bestBefore: newBestBefore }, now)
  
  // Sort only if byHand is false
  if (!updatedWeek.byHand) {
    const mealIds = orderByBestBefore(live(data.meals), week.mealIds, newBestBefore)
    updatedWeek = touch({ ...updatedWeek, mealIds }, now)
  }
  
  return {
    ...data,
    weeks: data.weeks.map(w => w.id === WEEK_ID ? updatedWeek : w)
  }
}

export function sortWeek(data: MenuData, now: Date): MenuData {
  const week = currentWeek(data)
  if (!week) {
    throw new MenuError(NO_WEEK)
  }
  
  const mealIds = orderByBestBefore(live(data.meals), week.mealIds, week.bestBefore)
  const updatedWeek = touch({ ...week, mealIds, byHand: false }, now)
  
  return {
    ...data,
    weeks: data.weeks.map(w => w.id === WEEK_ID ? updatedWeek : w)
  }
}
