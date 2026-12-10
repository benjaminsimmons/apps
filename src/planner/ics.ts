import type { Task } from './types.ts'

export function icsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
}

export function reminderIcs(task: Task, now: Date): string | null {
  if (task.remind === null) {
    return null
  }

  const uid = `${task.id}@planner`
  const dtstamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z/, 'Z')
  const [datePart, timePart] = task.remind.split('T')
  const [hours, minutes] = timePart.split(':')
  const dtstart = `${datePart.replace(/-/g, '')}T${hours}${minutes}00`

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Apps//Planner//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART:${dtstart}`,
    'DURATION:PT15M',
  ]

  if (task.repeat !== 'none') {
    let rule = ''
    switch (task.repeat) {
      case 'daily':
        rule = 'FREQ=DAILY'
        break
      case 'weekdays':
        rule = 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR'
        break
      case 'weekly':
        rule = 'FREQ=WEEKLY'
        break
      case 'monthly':
        rule = 'FREQ=MONTHLY'
        break
      case 'yearly':
        rule = 'FREQ=YEARLY'
        break
    }
    lines.push(`RRULE:${rule}`)
  }

  lines.push(`SUMMARY:${icsText(task.title)}`)

  if (task.notes !== '') {
    lines.push(`DESCRIPTION:${icsText(task.notes)}`)
  }

  lines.push(
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(task.title)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  )

  return lines.join('\r\n') + '\r\n'
}
