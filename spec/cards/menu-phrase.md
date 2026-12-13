# menu phrase.ts

**File:** `src/menu/phrase.ts`
**Tests:** `tests/menu-phrase.test.ts`
**Depends on:** `src/shared/dates.ts`, `src/menu/types.ts`

## Purpose
Reads best-before dates out of what was said or typed, such as `mince meat 1st Jan, chicken 2nd Jan`, into
items and dates. Pure code with no AI: what it cannot read is handed back as left over, for the user to retype
or for the optional Gemini step.

Dates it reads (case does not matter): `today`, `tomorrow`; a weekday (`friday`, the next one, today counting);
`2/1` or `2/1/27` or `2/1/2027` (day first); `1st Jan`, `1 Jan`, `1st of January`; `Jan 1`, `January 1st`;
the last two with an optional four-digit year after them (`1st Jan 2027`). Without a year, the date is in this year,
or in next year when that would be more than 7 days ago (on 28 December, `2nd Jan` is next year's).
Numbers written as words (`first of January`) are not read.

## Interface
```ts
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

export function tokens(text: string): string[]
export function trimFillers(words: string[]): string[]
export function readDate(words: string[], at: number, today: DateString): { date: DateString; length: number } | null
export function parseSpokenDates(text: string, today: DateString): ParsedPhrase
```

## Rules
- **tokens**: `tokens(text)` is exactly `text.toLowerCase().replace(/[,;!?]/g, ' , ').replace(/\.(\s|$)/g, ' , ').split(/\s+/).filter((t) => t !== '')`: words in lower case, with every comma, semicolon, `!`, `?` and sentence-ending full stop made a `','` word. `tokens('Mince, chicken. 2/1')` is `['mince', ',', 'chicken', ',', '2/1']`.
- **fillers**: `trimFillers(words)` drops words from the start while they are in `LEAD_WORDS` and from the end while they are in `TRAIL_WORDS`, and gives a new array. `trimFillers(['and', 'the', 'chicken', 'use', 'by'])` is `['chicken']`.
- **relative**: `readDate(words, at, today)` reads the date starting at `words[at]`, checking in this order. `today` gives `{ date: today, length: 1 }`; `tomorrow` gives `addDays(today, 1)`, length 1. A name in `WEEKDAYS` gives the first date on or after `today` with that weekday, length 1: with `n = (index - weekdayOf(today) + 7) % 7`, it is `addDays(today, n)`, where `weekdayOf(d)` is `new Date(d + 'T00:00:00Z').getUTCDay()`.
- **slash**: a word matching `/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/` is day, month and an optional year, length 1; a two-digit year means `2000 +` it. `2/1` is 2 January.
- **day-month**: a word matching `/^(\d{1,2})(st|nd|rd|th)?$/`, then optionally the word `of`, then a month name in `MONTHS`, is that day of that month. Then, when the next word matches `/^\d{4}$/`, it is the year and is read too. The length counts every word read: `1st of january 2027` is 4.
- **month-day**: a month name in `MONTHS` followed by a word matching `/^(\d{1,2})(st|nd|rd|th)?$/` is that day of that month, length 2, then an optional four-digit year word as in **day-month**.
- **month-lookup**: a word is a month only when `Object.hasOwn(MONTHS, word)` is true (so words such as `constructor` are never months).
- **year**: with no year given, the date is in `today`'s year; when that date is before `addDays(today, -7)` (dates compare as strings), it is in the next year instead. Then, with or without a year, the date is written `YYYY-MM-DD` with zero-padding and must pass `isValidDate`, otherwise `readDate` gives `null` (`31st Feb` is not a date). Anything else also gives `null`.
- **parse**: `parseSpokenDates(text, today)` walks the words of `tokens(text)` exactly as in the Shape: words build up an item until a date is read; the item, trimmed with `trimFillers` and joined with spaces, is found with that date (an empty item is dropped); a `','` word ends an item that has no date, which becomes left over. `parseSpokenDates('mince meat 1st Jan, chicken 2nd Jan', '2026-12-28')` gives `{ found: [{ item: 'mince meat', date: '2027-01-01' }, { item: 'chicken', date: '2027-01-02' }], leftOver: '' }`.
- **no-commas**: speech often has no commas; a date ends an item all the same, so `mince meat 1st of January chicken 2nd January` gives the same two items.
- **left-over**: words with no date after them are left over: `eggs, chicken 2nd Jan` gives chicken and `leftOver` `'eggs'`; `cheese sometime soon` gives no items and `leftOver` `'cheese sometime soon'`.

## Shape
The whole file, exactly. It uses the shared `dayOfWeek` (`src/shared/dates.ts`) and `byName` (`src/shared/records.ts`) instead of writing them again:
```ts
import { addDays, dayOfWeek, isValidDate } from '../shared/dates.ts'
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

function isMonth(word: string | undefined): word is string {
  return word !== undefined && Object.hasOwn(MONTHS, word)
}

export function readDate(words: string[], at: number, today: DateString): { date: DateString; length: number } | null {
  const word = words[at]
  if (word === undefined) return null
  if (word === 'today') return { date: today, length: 1 }
  if (word === 'tomorrow') return { date: addDays(today, 1), length: 1 }
  const weekday = WEEKDAYS.indexOf(word)
  if (weekday >= 0) return { date: addDays(today, (weekday - dayOfWeek(today) + 7) % 7), length: 1 }
  const slash = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/.exec(word)
  if (slash) {
    const year = slash[3] === undefined ? null : slash[3].length === 2 ? 2000 + Number(slash[3]) : Number(slash[3])
    return dated(Number(slash[1]), Number(slash[2]), year, 1, today)
  }
  const DAY = /^(\d{1,2})(st|nd|rd|th)?$/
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
```

## Out of scope
Numbers as words, times of day, amounts, matching items to ingredients (`match.ts`), calling Gemini (`speechAi.ts`).
