import type { PlannerData, Task } from './types.ts'
import { live } from '../shared/records.ts'
import { todayString } from '../shared/dates.ts'

/** The device's own time, written as reminders are: YYYY-MM-DDTHH:MM. */
export function localMinute(now: Date): string {
  return `${todayString(now)}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

/** Tasks still to do whose reminder came after `after` and no later than `now`, earliest first. */
export function dueReminders(data: PlannerData, after: string, now: string): Task[] {
  return live(data.tasks)
    .filter((t) => !t.done && t.remind !== null && t.remind > after && t.remind <= now)
    .sort((a, b) => (a.remind ?? '').localeCompare(b.remind ?? ''))
}

/** When to look from: the last look, but no more than a day ago; a first look starts now. */
export function lookFrom(last: string | null, now: Date): string {
  if (last === null || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(last)) return localMinute(now)
  const dayAgo = localMinute(new Date(now.getTime() - 24 * 60 * 60_000))
  return last < dayAgo ? dayAgo : last
}
