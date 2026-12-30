import { sameStays, type StayOnDay } from './stays.ts'
import type { Day } from './views.ts'

export interface DayRun {
  /** The first day of the run. */
  date: string
  /** The day, or `Sat 23 Jan to Mon 25 Jan` for several empty days in a row. */
  label: string
  bookings: Day['bookings']
  /** The stays from an earlier day that cover it. */
  stays: StayOnDay[]
}

/** A trip's days for its page: each day with bookings by itself, and empty days in a row, covered by the same stays, joined into one. */
export function dayRuns(days: Day[], staysOn: (date: string) => StayOnDay[] = () => []): DayRun[] {
  const runs: DayRun[] = []
  let first: string | null = null
  for (const day of days) {
    const last = runs.at(-1)
    const stays = staysOn(day.date)
    if (day.bookings.length === 0 && last !== undefined && first !== null && sameStays(last.stays) === sameStays(stays)) last.label = first + ' to ' + day.label
    else {
      runs.push({ ...day, stays })
      first = null
    }
    first = day.bookings.length > 0 ? null : first ?? day.label
  }
  return runs
}
