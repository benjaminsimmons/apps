import { live, touch } from '../shared/records.ts'
import { isValidDate, todayString } from '../shared/dates.ts'
import { MenuError, WEEK_ID } from './types.ts'
import { currentWeek } from './currentWeek.ts'
import { NO_MEAL } from './meals.ts'
import { orderByBestBefore } from './order.ts'
import { mealLimit, planSize, plannedSlots, sizeDays } from './slots.ts'
import { fitDays, idsIn, withIds } from './weekLists.ts'
import type { DateString, Meal, MenuData, Slot, Week } from './types.ts'

export const NO_WEEK = "Pick this week's meals first."
export const weekFull = (count: number): string => (count === 1 ? 'One meal is' : count + ' meals are') + ' picked already. Untick one first.'
export const WEEK_DATE = 'Pick the first day of the week.'
export const DATE_BAD = 'Enter the best-before date as a day, month and year.'

/** One best-before date to record. `key` is an ingredient key; `date` `''` removes the date. */
export interface DateEntry {
  key: string
  date: DateString
}

/** One meal of the day, day by day from the first: the meal picked, or null for a free day. It ends with the last meal picked. Only what
 * the plan has room for is there, so meals over its size stay picked out of sight. */
export function slotDays(data: MenuData, slot: Slot): (Meal | null)[] {
  const meals = live(data.meals)
  const size = planSize(data)
  let room = mealLimit(size, slot)
  const days: (Meal | null)[] = []
  for (const id of idsIn(currentWeek(data), slot)) {
    const meal = id === '' ? null : meals.find((m) => m.id === id)
    if (meal === undefined) continue
    if (meal !== null && room === 0) break
    days.push(meal)
    if (meal !== null) room--
  }
  while (days.at(-1) === null) days.pop()
  return fitDays(days, null, sizeDays(size))
}

/** The meals picked for one meal of the day, in eating order: one for each day, so the same meal can come more than once. */
export function slotMeals(data: MenuData, slot: Slot): Meal[] {
  return slotDays(data, slot).filter((m) => m !== null)
}

/** How many days to show for one meal of the day: every day once all its meals are picked, so the free ones show. */
export function daysShown(data: MenuData, slot: Slot): number {
  const size = planSize(data)
  return slotMeals(data, slot).length >= mealLimit(size, slot) ? sizeDays(size) : slotDays(data, slot).length
}

const dayIds = (data: MenuData, slot: Slot): string[] => slotDays(data, slot).map((m) => m?.id ?? '')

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
  return { ...data, weeks: data.weeks.some((w) => w.id === week.id) ? data.weeks.map((w) => (w.id === week.id ? next : w)) : [...data.weeks, next] }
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
  const ids = dayIds(data, slot)
  if (week !== null && ids.includes(mealId)) return putWeek(data, withIds(week, slot, ids.filter(id => id !== mealId)), now)
  return addDay(data, mealId, now, slot)
}

/** The days with more meals on them: after the last one, then on the free days between. */
export function addToDays(ids: string[], added: string[], days: number): string[] {
  const next = [...ids]
  for (const id of added) {
    if (next.length < days) next.push(id)
    else if (next.includes('')) next[next.indexOf('')] = id
  }
  return next
}

/** Has a meal on one more day, after what is picked already. */
export function addDay(data: MenuData, mealId: string, now: Date, slot: Slot = 'dinner'): MenuData {
  if (!live(data.meals).some(m => m.id === mealId)) {
    throw new MenuError(NO_MEAL)
  }
  const week = currentWeek(data) ?? newWeek(todayString(now), now)
  const limit = mealLimit(planSize(data), slot)
  if (slotMeals(data, slot).length >= limit) {
    throw new MenuError(weekFull(limit))
  }
  return putWeek(data, withIds(week, slot, addToDays(dayIds(data, slot), [mealId], sizeDays(planSize(data)))), now)
}

/** Has a meal on one day fewer, taking off its last day; the only day stays, as unticking the meal is what removes it. */
export function removeDay(data: MenuData, mealId: string, now: Date, slot: Slot = 'dinner'): MenuData {
  const week = needWeek(data)
  const ids = dayIds(data, slot)
  const last = ids.lastIndexOf(mealId)
  if (last === ids.indexOf(mealId)) return data
  return putWeek(data, withIds(week, slot, ids.filter((_, i) => i !== last)), now)
}

/** Swaps a meal with the one a day earlier or later, or with a free day, among the same meal of the day. `at` is its day, for one eaten on
 * several days; a free day is moved with the id `''`. */
export function moveMeal(data: MenuData, mealId: string, step: -1 | 1, now: Date, slot: Slot = 'dinner', at?: number): MenuData {
  const week = needWeek(data)
  // Days are counted as the week shows them, without ids whose meal is gone.
  const shown = dayIds(data, slot)
  const ids = [...shown, ...Array<string>(daysShown(data, slot) - shown.length).fill('')]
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

/** The meals the week shows by best-before date, each meal of the day by itself. Free days stay where they are, and meals over the
 * plan's size stay out of sight. */
function inDateOrder(data: MenuData, week: Week): Week {
  return plannedSlots(data).reduce((next, slot) => {
    const shown = dayIds(data, slot)
    const sorted = orderByBestBefore(live(data.meals), shown.filter((id) => id !== ''), week.bestBefore)
    const rest = [...idsIn(week, slot)]
    for (const id of shown) if (rest.includes(id)) rest.splice(rest.indexOf(id), 1)
    return withIds(next, slot, [...shown.map((id) => (id === '' ? '' : sorted.shift() ?? '')), ...rest.filter((id) => id !== '')])
  }, week)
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
