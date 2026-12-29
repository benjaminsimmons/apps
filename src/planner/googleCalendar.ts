import type { Task } from './types.ts'
import { repeatRule } from './ics.ts'

/** Google Calendar's page for a new event with the task's name, reminder time and repeat filled in; null without a reminder.
 * The notes are left out, so they never go into a web address. `zone` is the device's time zone, such as Australia/Brisbane. */
export function googleCalendarUrl(task: Task, zone: string): string | null {
  if (task.remind === null) return null
  const start = task.remind.slice(0, 16)
  const end = new Date(Date.parse(start + ':00Z') + 15 * 60_000).toISOString().slice(0, 16)
  const stamp = (at: string) => at.replace(/[-:]/g, '') + '00'
  const params = new URLSearchParams({ action: 'TEMPLATE', text: task.title, dates: stamp(start) + '/' + stamp(end), ctz: zone })
  const rule = repeatRule(task)
  if (rule !== '') params.set('recur', 'RRULE:' + rule)
  return 'https://calendar.google.com/calendar/render?' + params.toString()
}
