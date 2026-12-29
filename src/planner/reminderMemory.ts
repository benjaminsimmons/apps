import { EDITION } from '../shared/edition.ts'
import type { PlannerData, Task } from './types.ts'
import { dueReminders, localMinute } from './dueReminders.ts'

/** Where this browser keeps which reminders it has dealt with. The test version keeps its own. */
export const REMINDER_MEMORY = EDITION.prefix + 'planner-reminders'

export interface ReminderMemory {
  /** When this browser first looked: reminders before then are never shown. */
  since: string
  /** Opened or dismissed, by `reminderKey`. */
  handled: string[]
  /** Shown as a notification over other apps, by `reminderKey`. */
  notified: string[]
}

/** A task and its reminder's time, so a reminder moved to another time shows again. */
export const reminderKey = (task: Task): string => task.id + '@' + (task.remind ?? '')

/** What this browser kept, or null when it kept nothing that can be read. */
export function savedMemory(): ReminderMemory | null {
  try {
    const { since, handled, notified } = JSON.parse(localStorage.getItem(REMINDER_MEMORY) ?? 'null') as ReminderMemory
    return typeof since === 'string' && Array.isArray(handled) && Array.isArray(notified) ? { since, handled, notified } : null
  } catch {
    return null
  }
}

const dayBefore = (now: Date): string => localMinute(new Date(now.getTime() - 24 * 60 * 60_000))

/** Keeps the memory, without the reminders too old to show again. */
export function saveMemory(memory: ReminderMemory, now: Date): void {
  const recent = (keys: string[]) => keys.filter((k) => k.slice(k.lastIndexOf('@') + 1) >= dayBefore(now))
  try {
    localStorage.setItem(REMINDER_MEMORY, JSON.stringify({ ...memory, handled: recent(memory.handled), notified: recent(memory.notified) }))
  } catch {
    // The browser will not keep it; what was dismissed stays dismissed until the page is reloaded.
  }
}

/** The reminders to show: from the last day, after this browser first looked, and not opened or dismissed. */
export function waitingReminders(data: PlannerData, memory: ReminderMemory, now: Date): Task[] {
  const from = memory.since > dayBefore(now) ? memory.since : dayBefore(now)
  return dueReminders(data, from, localMinute(now)).filter((t) => !memory.handled.includes(reminderKey(t)))
}
