/** Which plan is this one. Plans are numbered in order from 0; the first has the id `WEEK_ID`, and the rest `plan-` and their number, so
 * two people who fill in the same plan change the same record. Pure. */
import { WEEK_ID, type MenuData, type Week } from './types.ts'

export const planId = (number: number): string => (number === 0 ? WEEK_ID : 'plan-' + number)

export const planNumber = (week: Week): number => (week.id === WEEK_ID ? 0 : Number(/^plan-([1-9]\d*)$/.exec(week.id)?.[1] ?? -1))

/** The last plan that has begun; null before the first. */
export function currentWeek(data: MenuData): Week | null {
  return data.weeks.reduce<Week | null>((latest, w) =>
    (w.deleted === true || planNumber(w) < 0 || (w.id !== WEEK_ID && w.begun !== true) || (latest !== null && planNumber(latest) > planNumber(w)) ? latest : w), null)
}
