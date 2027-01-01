/** The days the shopping list covers, and which of them an item has been bought for. */
import { addDays, dayLabel, isValidDate } from '../shared/dates.ts'
import { ingredientKey } from './match.ts'
import { daysText, openPlans } from './plans.ts'
import { SLOT_PLURALS, planSize, plannedSlots, shopDaysSet, sizeDays } from './slots.ts'
import { currentWeek } from './currentWeek.ts'
import { slotDays } from './week.ts'
import { SLOTS, type DateString, type Meal, type MenuData, type Slot, type Week } from './types.ts'

/** From one day to another, both shopped for. */
export interface ShopRange { from: DateString; to: DateString }

/** One meal on one day, with the plan it is in: 0 for this one. */
export interface Eaten { meal: Meal; slot: Slot; date: DateString; ahead: number; week: Week }

/** How many days from one day to another, both counted. */
export const daysFrom = (from: DateString, to: DateString): number => Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1

export const shopRange = (from: DateString, days: number): ShopRange => ({ from, to: addDays(from, days - 1) })

/** The days the settings say, from this plan's first day; null when there is no plan. */
export function usualRange(data: MenuData): ShopRange | null {
  const week = currentWeek(data)
  return week === null ? null : shopRange(week.start, shopDaysSet(data) ?? sizeDays(planSize(data)))
}

/** The days chosen on the shopping list, for the week it was chosen in. */
export interface ChosenDays { from: DateString; days: number; week: string }

/** The days shopped for: the ones chosen for this shop, or the settings' own. */
export function chosenRange(data: MenuData, chosen: ChosenDays | null): ShopRange | null {
  const usual = usualRange(data)
  return usual === null || chosen === null || chosen.week !== currentWeek(data)?.id || !isValidDate(chosen.from) ? usual : shopRange(chosen.from, chosen.days)
}

/** Every day of this plan and the ones ahead. */
export function everyDay(data: MenuData): ShopRange | null {
  const [week, last] = [currentWeek(data), openPlans(data).at(-1)]
  const end = last === undefined ? null : currentWeek(last)
  return week === null || last === undefined || end === null ? null : { from: week.start, to: lastDay(last, end) }
}

const lastDay = (plan: MenuData, week: Week): DateString => addDays(week.start, sizeDays(planSize(plan)) - 1)

export function eatenIn(data: MenuData, range: ShopRange): Eaten[] {
  return openPlans(data).flatMap((plan, ahead) => {
    const week = currentWeek(plan)
    if (week === null) return []
    return plannedSlots(plan).flatMap((slot) => slotDays(plan, slot).flatMap((meal, i) => {
      const date = addDays(week.start, i)
      return meal === null || date < range.from || date > range.to ? [] : [{ meal, slot, date, ahead, week }]
    }))
  })
}

/** True when the item was ticked off for that day of its plan. */
export function isBought(week: Week, key: string, date: DateString): boolean {
  const days = week.haveDays?.[key]
  return week.have?.includes(key) === true && (days === undefined || date < addDays(week.start, days))
}

/** The plan with an item ticked off for the days shopped for, or put back. */
export function withBought(plan: MenuData, week: Week, key: string, to: DateString, bought: boolean): Week {
  const have = (week.have ?? []).filter((k) => k !== key)
  const haveDays = { ...week.haveDays }
  delete haveDays[key]
  if (bought) {
    have.push(key)
    if (to < lastDay(plan, week)) haveDays[key] = Math.max(0, daysFrom(week.start, to))
  }
  const next: Week = { ...week, have, haveDays }
  if (Object.keys(haveDays).length === 0) delete next.haveDays
  return next
}

export const needs = (meal: Meal, key: string): boolean => meal.ingredients.some((i) => ingredientKey(i.name) === key)

/** What the list covers, such as `Everything for 4 to 13 Jan: 7 dinners and 4 lunches.` */
export function rangeText(data: MenuData, range: ShopRange): string {
  const eaten = eatenIn(data, range)
  const counts = [...SLOTS].reverse().flatMap((slot) => {
    const n = eaten.filter((e) => e.slot === slot).length
    return n === 0 ? [] : [n + ' ' + (n === 1 ? slot : SLOT_PLURALS[slot])]
  })
  return 'Everything for ' + daysText(range.from, range.to) + ': ' + (counts.length === 0 ? 'no meals picked' : counts.length === 1 ? counts[0] : counts.slice(0, -1).join(', ') + ' and ' + counts.at(-1)) + '.'
}

/** The days an item is for, such as `Mon 4 and Tue 12 Jan`; how many when there are more than four. */
export function forDays(days: DateString[]): string {
  if (days.length > 4) return days.length + ' days'
  const names = days.map((d, i) => (i < days.length - 1 && days[i + 1].slice(0, 7) === d.slice(0, 7) ? dayLabel(d).split(' ').slice(0, 2).join(' ') : dayLabel(d)))
  return names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1)
}
