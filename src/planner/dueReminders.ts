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
