# planner ics.ts

**File:** `src/planner/ics.ts`
**Tests:** `tests/planner-ics.test.ts`
**Depends on:** `src/planner/types.ts`

## Purpose
Reminders work through the user's own calendar: the app makes a small calendar file (.ics) for a task's reminder,
which the phone or computer adds to its calendar with an alert. No server is needed to send notifications.

## Interface
```ts
import type { Task } from './types.ts'

export function icsText(value: string): string
export function reminderIcs(task: Task, now: Date): string | null
```

## Rules
- **escape**: `icsText` puts a backslash before each backslash, semicolon and comma, and turns each newline into the two characters `\n`. Example: `icsText('a;b,c\\d\ne')` gives `'a\;b\\,c\\\\d\\ne'` (as a JavaScript string).
- **no-reminder**: `reminderIcs` returns null when `task.remind` is null.
- **lines**: otherwise it returns these lines, each ended with `\r\n`:
  `BEGIN:VCALENDAR`, `VERSION:2.0`, `PRODID:-//Apps//Planner//EN`, `BEGIN:VEVENT`,
  `UID:` + task id + `@planner`,
  `DTSTAMP:` + `now` in UTC as `YYYYMMDDTHHMMSSZ` (from `now.toISOString()`, with the dashes, colons and milliseconds removed),
  `DTSTART:` + the reminder as `YYYYMMDDTHHMM00` (the dashes and colon removed, seconds `00`, no `Z`, so it is local time),
  `DURATION:PT15M`,
  then `RRULE:` + the repeat rule when `task.repeat` is not `'none'`,
  `SUMMARY:` + `icsText(task.title)`,
  then `DESCRIPTION:` + `icsText(task.notes)` only when notes are not empty,
  `BEGIN:VALARM`, `ACTION:DISPLAY`, `DESCRIPTION:` + `icsText(task.title)`, `TRIGGER:PT0M`, `END:VALARM`, `END:VEVENT`, `END:VCALENDAR`.
- **repeat-rules**: `'daily'` is `FREQ=DAILY`, `'weekdays'` is `FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR`, `'weekly'` is `FREQ=WEEKLY`, `'monthly'` is `FREQ=MONTHLY`, `'yearly'` is `FREQ=YEARLY`.

## Out of scope
Time zones, line folding, reading calendar files.
