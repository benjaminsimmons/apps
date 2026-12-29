import type { DateString, Repeat, RepeatRule } from './types.ts'
import { addDays, todayString } from '../shared/dates.ts'
import { DAY, dayAtEnd, dayNumber, onOrAfter } from './dateWords.ts'
import { formatDue, repeatText } from './dates.ts'

/** What the words of a new task say about when it is. */
export interface TaskWhen {
  due: DateString
  /** YYYY-MM-DDTHH:MM; left out when no time was said. */
  remind?: string
  repeat?: Repeat
  repeatRule?: RepeatRule
}
export interface ReadTask extends TaskWhen { title: string }

type Often = { repeat: Repeat, rule?: RepeatRule, days?: number[] }

const TIME = /(?:^|\s)(?:(?:at|by) )?(?:(\d{1,2})(?:[:.](\d{2}))? ?([ap])\.?m\.?|(\d{1,2}):(\d{2})|(noon|midday))$/i
const EVERY_UNIT = /(?:^|\s)every (?:(other|second|2nd|\d{1,2}) )?(day|weekday|week|month|year)s?$/i
const EVERY_DAYS = new RegExp(`(?:^|\\s)every (other |second |2nd )?(${DAY}(?:(?:,? and |, ?| )${DAY})*)s?$`, 'i')
/** A title left ending like this was cut in the middle of a phrase, such as "Prepare for Friday" or "every 3rd Friday". */
const CUT_SHORT = /\b(?:for|before|after|until|till|from|to|or|and|the|of|between|than|every(?: \S+)?)$/i
/** Days that are names, not when to do the task. */
const NAMED_DAY = new RegExp(`\\b(?:good|black|freaky|ash|shrove|palm|easter|cyber) ${DAY}\\b`, 'i')
const PLAIN = { day: 'daily', weekday: 'weekdays', week: 'weekly', month: 'monthly', year: 'yearly' } as const

function timeAtEnd(text: string): { before: string, time: string } | null {
  const m = text.match(TIME)
  if (m === null || m.index === undefined) return null
  let hour = 12
  let minute = 0
  if (m[1] !== undefined) {
    hour = Number(m[1])
    if (hour < 1 || hour > 12) return null
    hour = (hour % 12) + (m[3].toLowerCase() === 'p' ? 12 : 0)
    minute = Number(m[2] ?? 0)
  } else if (m[4] !== undefined) {
    hour = Number(m[4])
    minute = Number(m[5])
  }
  if (hour > 23 || minute > 59) return null
  return { before: text.slice(0, m.index), time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` }
}

function oftenAtEnd(text: string): { before: string, often: Often } | null {
  const u = text.match(EVERY_UNIT)
  if (u !== null && u.index !== undefined) {
    const before = text.slice(0, u.index)
    const unit = u[2].toLowerCase() as keyof typeof PLAIN
    const every = u[1] === undefined ? 1 : Number(u[1]) || 2
    if (every === 1) return { before, often: { repeat: PLAIN[unit] } }
    if (unit === 'weekday' || every < 1) return null
    return { before, often: { repeat: 'custom', rule: { every, unit: (unit + 's') as RepeatRule['unit'] } } }
  }
  const d = text.match(EVERY_DAYS)
  if (d === null || d.index === undefined) return null
  const words = d[2].match(new RegExp(DAY, 'gi')) ?? []
  const days = [...new Set(words.map(dayNumber))].sort((a, b) => a - b)
  const every = d[1] === undefined ? 1 : 2
  const often: Often = days.length === 1 && every === 1 ? { repeat: 'weekly', days } : { repeat: 'custom', rule: { every, unit: 'weeks', days }, days }
  return { before: text.slice(0, d.index), often }
}

/** Reads a day, a time and a repeat said at the end of a new task's words, in any order, such as "Call the dentist Friday 3pm". Only the end is
 * read, so "Sunday roast" stays as it is. Null when nothing is said, or when the title left would be empty or cut short. */
export function readTask(text: string, now: Date): ReadTask | null {
  if (NAMED_DAY.test(text)) return null
  const today = todayString(now)
  let rest = text.trim().replace(/\s+/g, ' ')
  let day: DateString | undefined
  let time: string | undefined
  let often: Often | undefined
  for (let found = true; found;) {
    found = false
    rest = rest.replace(/[\s,.;:-]+$/, '')
    const o = often === undefined ? oftenAtEnd(rest) : null
    if (o !== null) { often = o.often; rest = o.before; found = true; continue }
    const t = time === undefined ? timeAtEnd(rest) : null
    if (t !== null) { time = t.time; rest = t.before; found = true; continue }
    const d = day === undefined ? dayAtEnd(rest, today, time !== undefined) : null
    if (d !== null) { day = d.day; rest = d.before; found = true }
  }
  if (rest === '' || CUT_SHORT.test(rest) || (day === undefined && time === undefined && often === undefined)) return null
  const passed = time !== undefined && time <= `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  let due = day ?? (passed ? addDays(today, 1) : today)
  const on = often?.repeat === 'weekdays' ? [1, 2, 3, 4, 5] : often?.days
  if (on !== undefined) due = on.map((n) => onOrAfter(due, n)).sort()[0]
  return {
    title: rest, due,
    ...(time !== undefined ? { remind: due + 'T' + time } : {}),
    ...(often !== undefined ? { repeat: often.repeat } : {}),
    ...(often?.rule !== undefined ? { repeatRule: often.rule } : {}),
  }
}

const REPEATS: Record<Exclude<Repeat, 'none' | 'custom'>, string> = {
  daily: 'every day', weekdays: 'every weekday', weekly: 'every week', monthly: 'every month', yearly: 'every year',
}
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** What was read, in words: "Due Fri 8 Jan 2027, reminder 15:00, every week". */
export function whenText(when: TaskWhen, today: DateString): string {
  const day = DAY_NAMES[new Date(when.due + 'T00:00:00Z').getUTCDay()]
  const due = formatDue(when.due, today)
  const parts = ['Due ' + (/\d/.test(due) ? day + ' ' + due : due.toLowerCase())]
  if (when.remind !== undefined) parts.push('reminder ' + when.remind.slice(11))
  if (when.repeat === 'custom' && when.repeatRule !== undefined) parts.push(repeatText(when.repeatRule).replace(/^E/, 'e'))
  else if (when.repeat !== undefined && when.repeat !== 'none' && when.repeat !== 'custom') parts.push(REPEATS[when.repeat])
  return parts.join(', ')
}
