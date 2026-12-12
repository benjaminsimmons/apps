import { addDays, isValidDate } from '../planner/dates.ts'
import type { DateString } from './types.ts'

export interface SpokenDate {
  /** What was said before the date, in lower case, for example `mince meat`. */
  item: string
  date: DateString
}
export interface ParsedPhrase {
  found: SpokenDate[]
  /** Words with no date after them, each run of words trimmed and joined with `, `; `''` when none. */
  leftOver: string
}

export const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6,
  jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11,
  dec: 12, december: 12,
}
export const WEEKDAYS: string[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
/** Dropped from the start of an item. */
export const LEAD_WORDS: string[] = ['and', 'then', 'also', 'the', 'my']
/** Dropped from the end of an item. */
export const TRAIL_WORDS: string[] = ['best', 'before', 'use', 'by', 'on', 'is', 'expires', 'expiry', 'until', 'till', 'date', 'bb']

export function tokens(text: string): string[] {
  return text.toLowerCase().replace(/[,;!?]/g, ' , ').replace(/\.(\s|$)/g, ' , ').split(/\s+/).filter((t) => t !== '')
}

export function trimFillers(words: string[]): string[] {
  let start = 0
  while (start < words.length && LEAD_WORDS.includes(words[start])) {
    start++
  }
  let end = words.length
  while (end > start && TRAIL_WORDS.includes(words[end - 1])) {
    end--
  }
  return words.slice(start, end)
}

function weekdayOf(d: DateString): number {
  return new Date(d + 'T00:00:00Z').getUTCDay()
}

function isMonth(word: string | undefined): word is string {
  return word !== undefined && Object.hasOwn(MONTHS, word)
}

/** The date for a day and month, in the given year or the year rule's; null when it is not a real date. */
function dated(day: number, month: number, year: number | null, length: number, today: DateString): { date: DateString; length: number } | null {
  const pad = (n: number) => String(n).padStart(2, '0')
  let y = year ?? Number(today.slice(0, 4))
  if (year === null && `${y}-${pad(month)}-${pad(day)}` < addDays(today, -7)) y += 1
  const date = `${y}-${pad(month)}-${pad(day)}`
  return isValidDate(date) ? { date, length } : null
}

/** A four-digit year word at `at`, or null. */
function yearAt(words: string[], at: number): number | null {
  const w = words[at]
  return w !== undefined && /^\d{4}$/.test(w) ? Number(w) : null
}

const DAY = /^(\d{1,2})(st|nd|rd|th)?$/

export function readDate(words: string[], at: number, today: DateString): { date: DateString; length: number } | null {
  const word = words[at]
  if (word === undefined) return null
  if (word === 'today') return { date: today, length: 1 }
  if (word === 'tomorrow') return { date: addDays(today, 1), length: 1 }
  const weekday = WEEKDAYS.indexOf(word)
  if (weekday >= 0) return { date: addDays(today, (weekday - weekdayOf(today) + 7) % 7), length: 1 }
  const slash = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/.exec(word)
  if (slash) {
    const year = slash[3] === undefined ? null : slash[3].length === 2 ? 2000 + Number(slash[3]) : Number(slash[3])
    return dated(Number(slash[1]), Number(slash[2]), year, 1, today)
  }
  const day = DAY.exec(word)
  if (day) {
    const next = words[at + 1] === 'of' ? at + 2 : at + 1
    const month = words[next]
    if (!isMonth(month)) return null
    const year = yearAt(words, next + 1)
    return dated(Number(day[1]), MONTHS[month], year, next - at + 1 + (year === null ? 0 : 1), today)
  }
  if (isMonth(word)) {
    const after = DAY.exec(words[at + 1] ?? '')
    if (!after) return null
    const year = yearAt(words, at + 2)
    return dated(Number(after[1]), MONTHS[word], year, 2 + (year === null ? 0 : 1), today)
  }
  return null
}

export function parseSpokenDates(text: string, today: DateString): ParsedPhrase {
  const words = tokens(text)
  const found: SpokenDate[] = []
  const pieces: string[][] = []
  let item: string[] = []
  let i = 0
  while (i < words.length) {
    if (words[i] === ',') {
      if (item.length > 0) pieces.push(item)
      item = []
      i += 1
      continue
    }
    const read = readDate(words, i, today)
    if (read === null) {
      item.push(words[i])
      i += 1
      continue
    }
    const name = trimFillers(item).join(' ')
    if (name !== '') found.push({ item: name, date: read.date })
    item = []
    i += read.length
  }
  if (item.length > 0) pieces.push(item)
  const leftOver = pieces.map((p) => trimFillers(p).join(' ')).filter((s) => s !== '').join(', ')
  return { found, leftOver }
}
