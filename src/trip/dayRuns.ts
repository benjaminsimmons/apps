import type { Day } from './views.ts'

export interface DayRun {
  /** The first day of the run. */
  date: string
  /** The day, or `Sat 23 Jan to Mon 25 Jan` for several empty days in a row. */
  label: string
  bookings: Day['bookings']
}

/** A trip's days for its page: each day with bookings by itself, and empty days in a row joined into one. */
export function dayRuns(days: Day[]): DayRun[] {
  const runs: DayRun[] = []
  let first: string | null = null
  for (const day of days) {
    const last = runs.at(-1)
    if (day.bookings.length === 0 && last !== undefined && first !== null) last.label = first + ' to ' + day.label
    else runs.push({ ...day })
    first = day.bookings.length > 0 ? null : first ?? day.label
  }
  return runs
}
