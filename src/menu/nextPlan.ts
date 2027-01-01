/** Starting the next plan: this one is kept as it was, and the next becomes this one. */
import { addDays, isValidDate, todayString } from '../shared/dates.ts'
import { live, touch } from '../shared/records.ts'
import { currentWeek, planNumber } from './currentWeek.ts'
import { ingredientKey } from './match.ts'
import { planAt, planStart } from './plans.ts'
import { planSize, settingsSize, sizeDays } from './slots.ts'
import { MenuError, type DateString, type Extra, type MenuData } from './types.ts'
import { NO_WEEK, WEEK_DATE, newWeek, putWeek } from './week.ts'

/** Days a finished plan is kept. */
const KEPT_DAYS = 365

/** This plan's extra items that are not ticked off. */
export function extrasLeft(data: MenuData): Extra[] {
  const week = currentWeek(data)
  return live(data.extras ?? []).filter((e) => week?.extras?.includes(e.id) === true && week.have?.includes(ingredientKey(e.name)) !== true)
}

/** The day the next plan would start: straight after this one, or today when that whole plan has gone by. */
export function nextStart(data: MenuData, today: DateString): DateString {
  const start = planStart(data, 1)
  return start === null || addDays(start, sizeDays(settingsSize(data))) <= today ? today : start
}

/** The last day of this plan; null when there is none. */
export function lastDay(data: MenuData): DateString | null {
  const next = planStart(data, 1)
  return next === null ? null : addDays(next, -1)
}

/** True once this plan's last day has gone by. */
export function hasEnded(data: MenuData, today: DateString): boolean {
  const last = lastDay(data)
  return last !== null && last < today
}

export function beginNext(data: MenuData, start: DateString, keepExtras: boolean, now: Date): MenuData {
  const week = currentWeek(data)
  if (week === null) throw new MenuError(NO_WEEK)
  if (!isValidDate(start)) throw new MenuError(WEEK_DATE)
  const next = { ...planAt(data, 1).weeks[0], start }
  const kept = keepExtras ? extrasLeft(data).map((e) => e.id) : []
  if (kept.length > 0) next.extras = [...new Set([...(next.extras ?? []), ...kept])]
  const oldest = addDays(todayString(now), -KEPT_DAYS)
  const weeks = data.weeks.filter((w) => w.id !== next.id).map((w) =>
    (w === week ? touch({ ...w, size: planSize(data) }, now)
      : planNumber(w) < planNumber(week) && w.start < oldest && w.deleted !== true ? touch({ ...newWeek(w.start, now), id: w.id, deleted: true }, now) : w))
  return { ...data, weeks: [...weeks, touch(next, now)] }
}

/** Moves the first day, with the plans after it; starts a plan on that day when there is none. */
export function setFirstDay(data: MenuData, start: DateString, now: Date): MenuData {
  if (!isValidDate(start)) throw new MenuError(WEEK_DATE)
  return putWeek(data, { ...(currentWeek(data) ?? newWeek(start, now)), start }, now)
}
