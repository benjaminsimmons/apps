import { useEffect, useRef, useState, type JSX } from 'react'
import type { PlannerData, Task } from './types.ts'
import { localMinute } from './dueReminders.ts'
import { reminderKey, savedMemory, saveMemory, waitingReminders, type ReminderMemory } from './reminderMemory.ts'
import { formatDue } from './dates.ts'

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
  const [now, setNow] = useState(() => new Date())
  const [memory, setMemory] = useState<ReminderMemory>(() => savedMemory() ?? { since: localMinute(new Date()), handled: [], notified: [] })
  // Worked out afresh each time, so a reminder that arrives late from another device still shows.
  const showing = loaded ? waitingReminders(data, memory, now) : []
  const latest = useRef({ showing, memory, onNotify })
  useEffect(() => { latest.current = { showing, memory, onNotify } })

  useEffect(() => {
    if (savedMemory() === null) saveMemory(latest.current.memory, new Date())
    // Another tab may have dealt with some since.
    const timer = window.setInterval(() => { setNow(new Date()); setMemory((before) => savedMemory() ?? before) }, EVERY)
    return () => window.clearInterval(timer)
  }, [])

  const keys = showing.map(reminderKey).join('\n')
  const told = useRef<string[]>([])
  useEffect(() => {
    const { showing: due, memory: mine, onNotify: tell } = latest.current
    const kept = savedMemory() ?? mine
    const fresh = due.filter((t) => ![...kept.notified, ...told.current].includes(reminderKey(t)))
    if (fresh.length === 0) return
    told.current.push(...fresh.map(reminderKey))
    saveMemory({ ...kept, notified: [...kept.notified, ...fresh.map(reminderKey)] }, new Date())
    for (const t of fresh) tell(t.title, t.id)
  }, [keys])

  if (showing.length === 0) return null
  const dismiss = (task: Task) => {
    const kept = savedMemory() ?? memory
    const next = { ...kept, handled: [...kept.handled, reminderKey(task)] }
    saveMemory(next, new Date())
    setMemory(next)
  }
  const today = localMinute(now).slice(0, 10)
  return (
    <ul className="reminder-alerts" role="alert" aria-label="Reminders">
      {showing.map((t) => {
        const [day, time] = (t.remind ?? '').split('T')
        return (
          <li key={t.id}>
            <p><strong>{day === today ? time : formatDue(day, today) + ' ' + time}</strong> {t.title}</p>
            <button type="button" onClick={() => { dismiss(t); onOpen(t.id) }} aria-label={'Open: ' + t.title}>Open</button>
            <button type="button" className="secondary" onClick={() => dismiss(t)} aria-label={'Dismiss: ' + t.title}>Dismiss</button>
          </li>
        )
      })}
    </ul>
  )
}
