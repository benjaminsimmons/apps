import { useEffect, useRef, useState, type JSX } from 'react'
import type { PlannerData } from './types.ts'
import { dueReminders, localMinute, lookFrom } from './dueReminders.ts'
import { formatDue } from './dates.ts'

/** Where this browser keeps when it last looked for reminders, so none shows twice. */
export const LAST_LOOK = 'planner-reminders-looked'
const EVERY = 15_000

/** Shows a notification over other apps, where the person allowed it. Phones only show one from the service worker. */
function notify(title: string, id: string): void {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  const options = { body: title, tag: 'planner-reminder-' + id }
  try {
    new Notification('Reminder', options)
  } catch {
    void navigator.serviceWorker?.getRegistration().then((r) => r?.showNotification('Reminder', options)).catch(() => undefined)
  }
}

export interface ReminderAlertsProps {
  data: PlannerData
  loaded: boolean
  onOpen: (taskId: string) => void
  onNotify?: (title: string, id: string) => void
}

/** While Planner is open, shows each task's reminder when its time comes, on whichever page is open. */
export function ReminderAlerts({ data, loaded, onOpen, onNotify = notify }: ReminderAlertsProps): JSX.Element | null {
  const [due, setDue] = useState<{ id: string, at: string }[]>([])
  const latest = useRef({ data, onNotify })
  useEffect(() => { latest.current = { data, onNotify } })
  useEffect(() => {
    if (!loaded) return
    const look = () => {
      const now = new Date()
      const minute = localMinute(now)
      const found = dueReminders(latest.current.data, lookFrom(localStorage.getItem(LAST_LOOK), now), minute)
      localStorage.setItem(LAST_LOOK, minute)
      if (found.length === 0) return
      setDue((before) => [...before.filter((b) => !found.some((f) => f.id === b.id)), ...found.map((t) => ({ id: t.id, at: t.remind ?? '' }))])
      for (const t of found) latest.current.onNotify(t.title, t.id)
    }
    look()
    const timer = window.setInterval(look, EVERY)
    return () => window.clearInterval(timer)
  }, [loaded])

  // A task finished, deleted or given another time since needs no alert.
  const showing = due.flatMap(({ id, at }) => data.tasks.filter((t) => t.id === id && !t.done && t.deleted !== true && t.remind === at))
  if (showing.length === 0) return null
  const dismiss = (id: string) => setDue((before) => before.filter((b) => b.id !== id))
  const today = localMinute(new Date()).slice(0, 10)
  return (
    <ul className="reminder-alerts" role="alert" aria-label="Reminders">
      {showing.map((t) => {
        const [day, time] = (t.remind ?? '').split('T')
        return (
          <li key={t.id}>
            <p><strong>{day === today ? time : formatDue(day, today) + ' ' + time}</strong> {t.title}</p>
            <button type="button" onClick={() => { dismiss(t.id); onOpen(t.id) }} aria-label={'Open: ' + t.title}>Open</button>
            <button type="button" className="secondary" onClick={() => dismiss(t.id)} aria-label={'Dismiss: ' + t.title}>Dismiss</button>
          </li>
        )
      })}
    </ul>
  )
}
