import type { Task } from './types.ts'
import { isRepeatRule } from './dates.ts'

export function icsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
}

/** The calendar rule for how often the task repeats, such as `FREQ=DAILY`; '' when it does not. */
export function repeatRule(task: Task): string {
  if (task.repeat === 'none') return ''
  
  switch (task.repeat) {
    case 'daily':
      return 'FREQ=DAILY'
    case 'weekdays': {
      return 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR'
    }
    case 'weekly':
      return 'FREQ=WEEKLY'
    case 'monthly':
      return 'FREQ=MONTHLY'
    case 'yearly':
      return 'FREQ=YEARLY'
    case 'custom': {
      if (!task.repeatRule || !isRepeatRule(task.repeatRule)) return ''
      
      const rule = task.repeatRule
      let freq = ''
      switch (rule.unit) {
        case 'days': freq = 'DAILY'; break
        case 'weeks': freq = 'WEEKLY'; break
        case 'months': freq = 'MONTHLY'; break
        case 'years': freq = 'YEARLY'; break
      }
      
      let rrule = `FREQ=${freq};INTERVAL=${rule.every}`
      
      if (rule.unit === 'weeks' && rule.days && rule.days.length > 0) {
        const weekdays = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
        const days = [...rule.days].sort((a, b) => a - b).map(d => weekdays[d - 1]).join(',')
        rrule += `;BYDAY=${days}`
      }
      
      return rrule
    }
  }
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

  const rule = repeatRule(task)
  if (rule) {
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
