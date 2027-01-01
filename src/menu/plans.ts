/** The plans after this one ("Menu planner: plan several weeks ahead, each with its own dates and shopping list"). A later plan is
 * read and changed by standing it in as this one, so everything that works on this week works on it too. */
import { addDays, dayLabel } from '../shared/dates.ts'
import { live } from '../shared/records.ts'
import { currentWeek, planId, planNumber } from './currentWeek.ts'
import { aheadCount, planSize, settingsSize, sizeDays } from './slots.ts'
import type { DateString, MenuData, Week } from './types.ts'

/** True for this plan and those still to come; a finished one is kept only for its history. */
export function isOpen(data: MenuData, week: Week): boolean {
  const current = currentWeek(data)
  return week.deleted !== true && current !== null && planNumber(week) >= planNumber(current)
}

/** The day a plan starts, each following on from the one before; `ahead` is 0 for this one. */
export function planStart(data: MenuData, ahead: number): DateString | null {
  const now = currentWeek(data)
  if (now === null) return null
  return ahead === 0 ? now.start : addDays(now.start, sizeDays(planSize(data)) + (ahead - 1) * sizeDays(settingsSize(data)))
}

/** The data with the plan `ahead` of this one standing in as this one. */
export function planAt(data: MenuData, ahead: number): MenuData {
  const [now, start] = [currentWeek(data), planStart(data, ahead)]
  if (ahead === 0 || now === null || start === null) return data
  const id = planId(planNumber(now) + ahead)
  const found = live(data.weeks).find((w) => w.id === id)
  const empty: Week = { id, updatedAt: new Date(0).toISOString(), start, mealIds: [], bestBefore: {}, byHand: false }
  return { ...data, weeks: [{ ...(found ?? empty), start, begun: true }] }
}

/** Makes one change to the plan `ahead` of this one. */
export function inPlan(data: MenuData, ahead: number, change: (data: MenuData) => MenuData): MenuData {
  const standing = planAt(data, ahead)
  const after = change(standing)
  if (standing === data) return after
  if (after.weeks === standing.weeks) return { ...after, weeks: data.weeks }
  const week = { ...after.weeks[0] }
  delete week.begun
  return { ...after, weeks: [...data.weeks.filter((w) => w.id !== week.id), week] }
}

/** This plan and each one ahead that can be planned, standing in as this one. */
export function openPlans(data: MenuData): MenuData[] {
  return currentWeek(data) === null ? [data] : Array.from({ length: aheadCount(data) + 1 }, (_, i) => planAt(data, i))
}

/** What a plan is called, such as `Next week`; `Next plan` when a plan is not seven days. */
export function planName(data: MenuData, ahead: number): string {
  const one = [planSize(data), settingsSize(data)].every((s) => sizeDays(s) === 7) ? 'week' : 'plan'
  return ahead === 0 ? 'This ' + one : ahead === 1 ? 'Next ' + one : 'In ' + ahead + ' ' + one + 's'
}

/** A plan in the middle of a sentence: `this week`, `next week`, then `the week of 18 Jan`. */
export function planPhrase(data: MenuData, ahead: number): string {
  const start = planStart(data, ahead)
  if (ahead < 2 || start === null) return planName(data, ahead).toLowerCase()
  return 'the ' + planName(data, 0).split(' ')[1] + ' of ' + daysText(start, start)
}

/** What a week has, such as `this week's meals` or `the meals for the week of 18 Jan`. */
export const ofWeek = (week: string, what: string): string => (week.startsWith('the ') ? 'the ' + what + ' for ' + week : week + "'s " + what)

/** Two days as `4 to 10 Jan` or `28 Jan to 3 Feb`. */
export function daysText(from: DateString, to: DateString): string {
  const [a, b] = [from, to].map((d) => dayLabel(d).split(' ').slice(1))
  return from === to ? b.join(' ') : (a[1] === b[1] ? a[0] : a.join(' ')) + ' to ' + b.join(' ')
}
