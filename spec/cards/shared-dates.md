# shared dates.ts

**File:** `src/shared/dates.ts`
**Tests:** `tests/shared-dates.test.ts`
**Depends on:** none

## Purpose
Small, pure helpers for calendar days written as YYYY-MM-DD strings, used by every app: checking a date,
today's date, adding days, and the short label such as `Fri 22 Jan`. No time zones: a date is a calendar day.
They used to live in the Planner's `dates.ts` and the Trip planner's `views.ts`; this is now their only home.

## Interface
```ts
/** A calendar day written YYYY-MM-DD, for example '2027-03-04'. */
export type DateString = string

export function isValidDate(value: string): boolean
export function todayString(now?: Date): DateString
export function addDays(date: DateString, days: number): DateString
export function dayLabel(date: DateString): string
export function dayOfWeek(date: DateString): number
```

## Rules
- **valid-date-format**: `isValidDate` is true only for exactly four digits, a dash, two digits, a dash, two digits. `'2027-03-04'` is valid; `'2027-3-4'`, `'04/03/2027'`, `''` and `'2027-03-04T00:00'` are not.
- **valid-date-real-day**: the day must exist in the calendar. `'2028-02-29'` is valid (leap year); `'2027-02-29'`, `'2027-04-31'`, `'2027-13-01'` and `'2027-00-10'` are not.
- **today-local**: `todayString(now)` is the local calendar date of `now` (default: the current time), using `getFullYear`, `getMonth` and `getDate`, zero-padded. Example: `new Date(2027, 2, 4, 23, 59)` gives `'2027-03-04'`.
- **add-days**: `addDays('2027-02-27', 2)` is `'2027-03-01'`; `addDays('2027-01-01', -1)` is `'2026-12-31'`. Work in UTC internally (`Date.UTC`) so daylight-saving changes never shift the day.
- **day-label**: `dayLabel('2027-01-22')` is `'Fri 22 Jan'`: the short weekday (`Sun` to `Sat`), the day of the month without a leading zero, and the short month (`Jan` to `Dec`), from the UTC date. Do not use `toLocaleDateString`.
- **day-label-invalid**: `dayLabel` throws `new Error('Invalid date format')` for any text `isValidDate` rejects, for example `'2027-02-30'`.
- **day-of-week**: `dayOfWeek(date)` is the day of the week, `0` for Sunday to `6` for Saturday, worked out in UTC so the time zone never moves it. Example: `dayOfWeek('2027-01-04')` is `1` (a Monday).

## Shape
The whole file, exactly:
```ts
/** A calendar day written YYYY-MM-DD, for example '2027-03-04'. */
export type DateString = string

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  if (month < 1 || month > 12) return false
  if (day < 1 || day > 31) return false
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

export function todayString(now: Date = new Date()): DateString {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function addDays(date: DateString, days: number): DateString {
  const [year, month, day] = date.split('-').map(Number)
  const next = new Date(Date.UTC(year, month - 1, day))
  next.setUTCDate(next.getUTCDate() + days)
  const nextMonth = String(next.getUTCMonth() + 1).padStart(2, '0')
  const nextDay = String(next.getUTCDate()).padStart(2, '0')
  return `${next.getUTCFullYear()}-${nextMonth}-${nextDay}`
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function dayLabel(date: DateString): string {
  if (!isValidDate(date)) throw new Error('Invalid date format')
  const [year, month, day] = date.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day))
  return `${WEEKDAYS[utc.getUTCDay()]} ${day} ${MONTHS[utc.getUTCMonth()]}`
}

/** The day of the week of a date: 0 for Sunday to 6 for Saturday. */
export function dayOfWeek(date: DateString): number {
  return new Date(date + 'T00:00:00Z').getUTCDay()
}
```

## Out of scope
Times of day, time zones, other date formats, any date library, and the Planner-only helpers
(`isOverdue`, `formatDue`, `nextDate`), which stay in `src/planner/dates.ts`.
