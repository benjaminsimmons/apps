import type { DateString } from './types.ts'
import { addDays, dayOfWeek, isValidDate } from '../shared/dates.ts'
import { nextDate } from './dates.ts'

/** 1 Monday to 7 Sunday. */
const DAYS: Record<string, number> = {
  monday: 1, mon: 1, tuesday: 2, tues: 2, tue: 2, wednesday: 3, wed: 3, thursday: 4, thurs: 4, thu: 4, friday: 5, fri: 5, saturday: 6, sat: 6, sunday: 7, sun: 7,
}
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
/** Longest first, so "tuesday" is never read as "tue". */
export const DAY = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tues|thurs|mon|tue|wed|thu|fri|sat|sun)'
const MONTH = '(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)'
const NTH = '(\\d{1,2})(?:st|nd|rd|th)?'
/** Short names that are also everyday words or easily a slip, so they need "on", "by", "next" or "this" first, or a time after them. */
const PLAIN_WORDS = ['sat', 'sun', 'wed', 'mon']

export const dayNumber = (word: string): number => DAYS[word.toLowerCase()]
const weekday = (date: DateString): number => (dayOfWeek(date) === 0 ? 7 : dayOfWeek(date))
const pad = (n: number): string => String(n).padStart(2, '0')

/** The first date with that weekday on or after `from`. */
export function onOrAfter(from: DateString, day: number): DateString {
  return addDays(from, (day - weekday(from) + 7) % 7)
}

/** That day and month, this year or, once it has passed, next year; null when there is no such day. */
function dayMonth(day: number, month: number, year: string | undefined, today: DateString): DateString | null {
  const at = (y: number) => `${y}-${pad(month)}-${pad(day)}`
  if (year !== undefined) return isValidDate(at(Number(year))) ? at(Number(year)) : null
  const now = Number(today.slice(0, 4))
  const found = [now, now + 1].map(at).find((d) => isValidDate(d) && d >= today)
  return found ?? null
}

const monthNumber = (word: string): number => MONTHS.indexOf(word.slice(0, 3).toLowerCase()) + 1

type Read = (m: RegExpMatchArray, today: DateString, timed: boolean) => DateString | null

/** "Turn the heating on tomorrow" keeps its "on". */
const NOT_ON = 'by|due|due by'
/** "Friday 8 January" and "the 5th of March". */
const DAY_FIRST = `(?:${DAY},? )?(?:the )?`

/** Each way to say a day, read at the very end of the words; `lead` is "on", "by" or "due" before it. */
const WAYS: [RegExp, Read][] = [
  [end('(today|tonight)', NOT_ON), (_m, today) => today],
  [end('(?:the )?day after tomorrow', NOT_ON), (_m, today) => addDays(today, 2)],
  [end('tomorrow', NOT_ON), (_m, today) => addDays(today, 1)],
  [end('next week', NOT_ON), (_m, today) => addDays(today, 7)],
  [end('next month', NOT_ON), (_m, today) => nextDate(today, 'monthly')],
  [end('in (\\d{1,3}|a|an|one|two|three) (day|week|month)s?', NOT_ON), (m, today) => {
    const n = { a: 1, an: 1, one: 1, two: 2, three: 3 }[m[2].toLowerCase()] ?? Number(m[2])
    if (n < 1) return null
    const unit = m[3].toLowerCase()
    if (unit !== 'month') return addDays(today, unit === 'week' ? n * 7 : n)
    return n > 99 ? null : nextDate(today, 'custom', { every: n, unit: 'months' })
  }],
  [end(`(?:(next|this) )?(${DAY})`), (m, today, timed) => {
    const lead = timed || m[1] !== undefined || m[2] !== undefined
    if (!lead && PLAIN_WORDS.includes(m[3].toLowerCase())) return null
    const day = dayNumber(m[3])
    if (m[2]?.toLowerCase() === 'next') return addDays(today, 8 - weekday(today) + day - 1)
    return onOrAfter(addDays(today, 1), day)
  }],
  [end(`${DAY_FIRST}${NTH}(?: of)? (${MONTH})(?:,? (\\d{4}))?`), (m, today) => dayMonth(Number(m[2]), monthNumber(m[3]), m[4], today)],
  [end(`${DAY_FIRST}(${MONTH}) ${NTH}(?:,? (\\d{4}))?`), (m, today) => dayMonth(Number(m[3]), monthNumber(m[2]), m[4], today)],
  [end('(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}))?'), (m, today) => (m[1] === undefined && m[4] === undefined ? null : dayMonth(Number(m[2]), Number(m[3]), m[4], today))],
]

function end(words: string, lead = 'on|by|due|due on|due by'): RegExp {
  return new RegExp(`(?:^|\\s)(?:(${lead}) )?${words}$`, 'i')
}

/** The day said at the end of `text`, and the words before it; null when the words do not end with a day. `timed` is true when a time was said too. */
export function dayAtEnd(text: string, today: DateString, timed = false): { before: string, day: DateString } | null {
  for (const [way, read] of WAYS) {
    const m = text.match(way)
    if (m === null || m.index === undefined) continue
    const day = read(m, today, timed)
    if (day !== null) return { before: text.slice(0, m.index), day }
  }
  return null
}
