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
import type { DateString, Repeat } from './types.ts'

export { addDays, isValidDate, todayString } from '../shared/dates.ts'
export function isOverdue(due: DateString | null, today: DateString): boolean
export function formatDue(due: DateString, today: DateString): string
export function nextDate(date: DateString, repeat: Repeat): DateString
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

## Shape
The first lines of the file, exactly:
```ts
import type { DateString, Repeat } from './types.ts'
import { addDays } from '../shared/dates.ts'

export { addDays, isValidDate, todayString } from '../shared/dates.ts'
```
`formatDue` and `nextDate` call the imported `addDays`.

## Out of scope
Times of day, time zones, other date formats, any date library.
