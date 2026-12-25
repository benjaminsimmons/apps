# planner dates.ts

**File:** `src/planner/dates.ts`
**Tests:** `tests/planner-dates.test.ts`
**Depends on:** `src/planner/types.ts`, `src/shared/dates.ts`

## Purpose
Small, pure helpers for due dates written as YYYY-MM-DD strings. No time zones: a date is a calendar day.
The general helpers (`isValidDate`, `todayString`, `addDays`) live in `src/shared/dates.ts`; this file passes them
on unchanged, so the Planner's own files keep importing them from `./dates.ts`.

## Interface
```ts
import type { DateString, Repeat, RepeatRule } from './types.ts'

export { addDays, isValidDate, todayString } from '../shared/dates.ts'
export function isOverdue(due: DateString | null, today: DateString): boolean
export function formatDue(due: DateString, today: DateString): string
export function nextDate(date: DateString, repeat: Repeat, rule?: RepeatRule): DateString
export function isRepeatRule(v: unknown): v is RepeatRule
export function repeatText(rule: RepeatRule): string
```

## Rules
- **re-exports**: `isValidDate`, `todayString` and `addDays` are the functions from `src/shared/dates.ts` itself, passed on with `export { addDays, isValidDate, todayString } from '../shared/dates.ts'`, not copies. Do not write them again in this file.
- **overdue**: `isOverdue(due, today)` is true only when `due` is not null and is before `today`. `isOverdue('2027-03-03', '2027-03-04')` is true; the same day is false; null is false.
- **format-relative**: `formatDue` gives `'Today'`, `'Tomorrow'` or `'Yesterday'` when the due date is today, one day after or one day before.
- **format-absolute**: otherwise it gives the day without a leading zero, the English three-letter month and the year: `formatDue('2027-03-04', '2026-12-09')` is `'4 Mar 2027'`. Months: Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec. Do not use `toLocaleDateString`.

- **next-simple**: `nextDate` gives the next day for `'daily'`, seven days later for `'weekly'`, and `date` unchanged for `'none'`. Example: `nextDate('2027-12-31', 'daily')` is `'2028-01-01'`.
- **next-weekdays**: for `'weekdays'` it gives the next Monday to Friday after `date`. Friday `'2027-03-05'` gives Monday `'2027-03-08'`; Saturday `'2027-03-06'` gives `'2027-03-08'`; Monday `'2027-03-08'` gives `'2027-03-09'`. Work it out by stepping: `let next = addDays(date, 1)`, then while the weekday of `next` is 6 (Saturday) or 0 (Sunday), `next = addDays(next, 1)`. The weekday of a date is `new Date(Date.UTC(y, m - 1, d)).getUTCDay()`. Write `nextDate` as a `switch` on `repeat` with a `return` in each case; declare no variable before the `switch`.
- **next-monthly**: for `'monthly'` it gives the same day next month, or that month's last day when it is shorter. `'2027-01-31'` gives `'2027-02-28'`; `'2027-12-15'` gives `'2028-01-15'`.
- **next-yearly**: for `'yearly'` it gives the same day next year; 29 February gives 28 February. `'2028-02-29'` gives `'2029-02-28'`.
- **next-custom** ("Add a custom repeat schedule eg  every x days. Or every mon wed fri"): for `'custom'`, `nextDate` follows `rule` (no rule gives `date` unchanged). Days, months and years count on from `date`, a short month using its last day. Weeks with ticked `days` go to the next ticked day later in the same Monday to Sunday week, or else to the first ticked day of the week `every` weeks on; with no days ticked, `every` weeks later. `isRepeatRule` checks a rule read from a file or a form, and `repeatText` writes it in words.

## Shape
The whole file, exactly. It uses the shared `dayOfWeek` (`src/shared/dates.ts`) and `byName` (`src/shared/records.ts`) instead of writing them again:
```ts
import type { DateString, Repeat, RepeatRule } from './types.ts'
import { addDays, dayOfWeek } from '../shared/dates.ts'

export { addDays, isValidDate, todayString } from '../shared/dates.ts'

export function isOverdue(due: DateString | null, today: DateString): boolean {
  if (due === null) return false
  return due < today
}

export function formatDue(due: DateString, today: DateString): string {
  if (due === today) return 'Today'
  
  const tomorrow = addDays(today, 1)
  if (due === tomorrow) return 'Tomorrow'
  
  const yesterday = addDays(today, -1)
  if (due === yesterday) return 'Yesterday'
  
  const [year, month, day] = due.split('-').map(Number)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${day} ${months[month - 1]} ${year}`
}

/** True when `v` is a custom repeat the app can use. */
export function isRepeatRule(v: unknown): v is RepeatRule {
  if (typeof v !== 'object' || v === null) return false
  const { every, unit, days } = v as Record<string, unknown>
  if (typeof every !== 'number' || !Number.isInteger(every) || every < 1 || every > 99) return false
  if (unit !== 'days' && unit !== 'weeks' && unit !== 'months' && unit !== 'years') return false
  return days === undefined || (Array.isArray(days) && days.every((d) => Number.isInteger(d) && d >= 1 && d <= 7))
}

/** A custom repeat in words, such as "Every 2 weeks on Mon, Wed, Fri". */
export function repeatText(rule: RepeatRule): string {
  const often = rule.every === 1 ? 'Every ' + rule.unit.slice(0, -1) : `Every ${rule.every} ${rule.unit}`
  if (rule.unit !== 'weeks' || !rule.days || rule.days.length === 0) return often
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  return often + ' on ' + [...rule.days].sort((a, b) => a - b).map((d) => names[d - 1]).join(', ')
}

function addMonths(date: DateString, count: number): DateString {
  const [year, month, day] = date.split('-').map(Number)
  const months = year * 12 + (month - 1) + count
  const y = Math.floor(months / 12)
  const m = (months % 12) + 1
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${y}-${String(m).padStart(2, '0')}-${String(Math.min(day, last)).padStart(2, '0')}`
}

function nextCustom(date: DateString, rule: RepeatRule): DateString {
  if (rule.unit === 'days') return addDays(date, rule.every)
  if (rule.unit === 'months') return addMonths(date, rule.every)
  if (rule.unit === 'years') return addMonths(date, rule.every * 12)
  const days = [...(rule.days ?? [])].sort((a, b) => a - b)
  if (days.length === 0) return addDays(date, rule.every * 7)
  const today = dayOfWeek(date) === 0 ? 7 : dayOfWeek(date)
  const later = days.find((d) => d > today)
  if (later !== undefined) return addDays(date, later - today)
  return addDays(date, 1 - today + rule.every * 7 + days[0] - 1)
}

export function nextDate(date: DateString, repeat: Repeat, rule?: RepeatRule): DateString {
  switch (repeat) {
    case 'daily':
      return addDays(date, 1)
    case 'weekly':
      return addDays(date, 7)
    case 'monthly': {
      const [year, month, day] = date.split('-').map(Number)
      const nextMonth = month === 12 ? 1 : month + 1
      const nextYear = month === 12 ? year + 1 : year
      const lastDayOfMonth = new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate()
      const actualDay = Math.min(day, lastDayOfMonth)
      const nextMonthStr = String(nextMonth).padStart(2, '0')
      const actualDayStr = String(actualDay).padStart(2, '0')
      return `${nextYear}-${nextMonthStr}-${actualDayStr}`
    }
    case 'yearly': {
      const [y, m, d] = date.split('-').map(Number)
      const nextYear = y + 1
      if (m === 2 && d === 29) {
        return `${nextYear}-02-28`
      }
      return `${nextYear}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    }
    case 'weekdays': {
      let next = addDays(date, 1)
      while (dayOfWeek(next) === 0 || dayOfWeek(next) === 6) {
        next = addDays(next, 1)
      }
      return next
    }
    case 'none':
      return date
    case 'custom':
      return rule ? nextCustom(date, rule) : date
  }
}
```

## Out of scope
Times of day, time zones, other date formats, any date library.
