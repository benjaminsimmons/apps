import { live, touch } from '../shared/records.ts'
import { isValidDate, todayString } from '../shared/dates.ts'
import { MenuError, WEEK_ID, WEEK_SIZE } from './types.ts'
import { NO_MEAL } from './meals.ts'
import { orderByBestBefore } from './order.ts'
import { plannedSlots } from './slots.ts'
import { changeLists, idsIn, withIds } from './weekLists.ts'
import type { DateString, Meal, MenuData, Slot, Week } from './types.ts'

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

/** The meals picked for one meal of the day, in eating order: one for each day, so the same meal can come more than once. */
export function slotMeals(data: MenuData, slot: Slot): Meal[] {
  const meals = live(data.meals)
  return idsIn(currentWeek(data), slot).flatMap((id) => meals.find((m) => m.id === id) ?? [])
}

/** Every meal of the week, for each meal of the day that is planned. */
export function weekMeals(data: MenuData): Meal[] {
  return plannedSlots(data).flatMap((slot) => slotMeals(data, slot))
}

export function newWeek(start: DateString, now: Date): Week {
  return { id: WEEK_ID, start, mealIds: [], bestBefore: {}, byHand: false, updatedAt: now.toISOString() }
}

export function startWeek(data: MenuData, start: DateString, now: Date): MenuData {
  if (!isValidDate(start)) {
    throw new MenuError(WEEK_DATE)
  }
  return { ...data, weeks: [...data.weeks.filter(w => w.id !== WEEK_ID), newWeek(start, now)] }
}

/** The data with the week put in place of the one it was made from. */
export function putWeek(data: MenuData, week: Week, now: Date): MenuData {
  const next = touch(week, now)
  return { ...data, weeks: currentWeek(data) === null ? [...data.weeks.filter(w => w.id !== WEEK_ID), next] : data.weeks.map(w => w.id === WEEK_ID ? next : w) }
}

function needWeek(data: MenuData): Week {
  const week = currentWeek(data)
  if (!week) {
    throw new MenuError(NO_WEEK)
  }
  return week
}

/** Picks a meal for one day, or takes it off every day it was on. */
export function togglePick(data: MenuData, mealId: string, now: Date, slot: Slot = 'dinner'): MenuData {
  const week = currentWeek(data)
  const ids = idsIn(week, slot)
  if (week !== null && ids.includes(mealId)) return putWeek(data, withIds(week, slot, ids.filter(id => id !== mealId)), now)
  return addDay(data, mealId, now, slot)
}

/** Has a meal on one more day, after what is picked already. */
export function addDay(data: MenuData, mealId: string, now: Date, slot: Slot = 'dinner'): MenuData {
  if (!live(data.meals).some(m => m.id === mealId)) {
    throw new MenuError(NO_MEAL)
  }
  const week = currentWeek(data) ?? newWeek(todayString(now), now)
  const ids = idsIn(week, slot)
  if (ids.length >= WEEK_SIZE) {
    throw new MenuError(WEEK_FULL)
  }
  return putWeek(data, withIds(week, slot, [...ids, mealId]), now)
}

/** Has a meal on one day fewer, taking off its last day; the only day stays, as unticking the meal is what removes it. */
export function removeDay(data: MenuData, mealId: string, now: Date, slot: Slot = 'dinner'): MenuData {
  const week = needWeek(data)
  const ids = idsIn(week, slot)
  const last = ids.lastIndexOf(mealId)
  if (last === ids.indexOf(mealId)) return data
  return putWeek(data, withIds(week, slot, ids.filter((_, i) => i !== last)), now)
}

/** Swaps a meal with the one a day earlier or later, among the same meal of the day. `at` is its place in `slotMeals`, for one eaten on several days. */
export function moveMeal(data: MenuData, mealId: string, step: -1 | 1, now: Date, slot: Slot = 'dinner', at?: number): MenuData {
  const week = needWeek(data)
  // Places are counted as the week shows them, without ids whose meal is gone.
  const ids = slotMeals(data, slot).map(m => m.id)
  const from = at ?? ids.indexOf(mealId)
  if (from === -1 || ids[from] !== mealId) {
    throw new MenuError(NO_MEAL)
  }
  const to = from + step
  if (to < 0 || to >= ids.length) {
    return data
  }
  ;[ids[from], ids[to]] = [ids[to], ids[from]]
  return putWeek(data, { ...withIds(week, slot, ids), byHand: true }, now)
}

/** Every list by best-before date, each meal of the day by itself. */
function inDateOrder(data: MenuData, week: Week): Week {
  return changeLists(week, (ids) => orderByBestBefore(live(data.meals), ids, week.bestBefore))
}

export function recordDates(data: MenuData, entries: DateEntry[], now: Date): MenuData {
  const week = needWeek(data)
  
  // Validate all dates first
  for (const entry of entries) {
    if (entry.date !== '' && !isValidDate(entry.date)) {
      throw new MenuError(DATE_BAD)
    }
  }
  
  const bestBefore = { ...week.bestBefore }
  for (const entry of entries) {
    if (entry.date === '') delete bestBefore[entry.key]
    else bestBefore[entry.key] = entry.date
  }
  const dated = { ...week, bestBefore }
  return putWeek(data, week.byHand ? dated : inDateOrder(data, dated), now)
}

export function sortWeek(data: MenuData, now: Date): MenuData {
  return putWeek(data, { ...inDateOrder(data, needWeek(data)), byHand: false }, now)
}
