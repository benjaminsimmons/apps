# trip TripTransferView.tsx

**File:** `src/trip/TripTransferView.tsx`
**Tests:** `tests/trip-TripTransferView.test.tsx`
**Depends on:** `src/shared/askClaude.ts`, `src/trip/importFile.ts`

## Purpose
Backup and restore for every trip, and bringing a trip in from the import format, which Claude can write after
reading booking emails.

## Interface
```ts
import type { JSX } from 'react'

export interface TripTransferViewProps {
  onExport: () => void
  /** The number of trips restored, or null when the file is not a backup (the page then shows why). */
  onRestore: (text: string) => number | null
  /** The trip and its number of bookings, or null when the text could not be imported (the page shows why). */
  onImport: (text: string) => { tripId: string; count: number } | null
}

export const CLAUDE_PROMPT: string

export function TripTransferView(props: TripTransferViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Import and export`.
- **backup**: `<h2>` reading `Back up`, a `<p>` reading `Download a copy of every trip, with its bookings and to-dos. Keep it somewhere safe, such as your email or a cloud folder.`, and a `type="button"` button `Download backup` that calls `onExport`.
- **restore-pick**: `<h2>` reading `Restore a backup`, a `<p>` reading `Every trip in the backup comes back as it was. Trips you have here that are not in the backup are kept.`, a visible `<label htmlFor="trip-restore-file">` reading `Choose a backup file` and `<input id="trip-restore-file" type="file" accept=".json,application/json">`. Choosing a file reads it with `file.text()` and keeps the text and the file's name; it does not restore yet. The input is then emptied (`event.target.value = ''`).
- **restore-confirm**: while a file is waiting, a `<div className="confirm">` shows a `<p>` reading `Restore the trips in ` + the file name + `?`, a `type="button"` button `Restore backup` and a `type="button"` button `Cancel` with `className="secondary"`. `Restore backup` calls `onRestore(text)`; when that gives a number `n`, a `<p role="status">` reads `Backup restored: 1 trip.` or `Backup restored: n trips.`. Either button closes the confirmation.
- **import**: `<h2>` reading `Import a trip`, a `<p>` reading `Paste a trip written in the import format, for example by Claude after reading your booking emails.`, a visible `<label htmlFor="trip-import">` reading `Paste to import`, `<textarea id="trip-import" rows={6}>`, and a `type="button"` button `Import trip`. It calls `onImport(text)`; when that is not null the box is emptied and a `<p role="status">` reads `Trip imported with 1 booking.` or `Trip imported with n bookings.`
- **format**: then a `<details>` with `<summary>` reading `The import format`, a `<pre>` with `IMPORT_EXAMPLE`, and a `<p>` reading `type is flight, stay, train, car, activity or other. Dates are year-month-day and times are 24-hour, such as 07:40. Set booked to false for anything still to book.`
- **ask-claude**: `<h2>` reading `Ask Claude to bring bookings in`, a `<p>` reading `Claude can read your booking emails and write them in the import format. Copy the prompt, give it to Claude, then paste Claude's answer into the box above.`, a `type="button"` button `Copy prompt for Claude` that calls `navigator.clipboard.writeText(CLAUDE_PROMPT)` and then shows `Prompt copied. Paste it into Claude.` in a `<p role="status">`, or `Copying did not work. Use Open Claude instead.` when that rejects or `navigator.clipboard` is missing; and a link `Open Claude` with `href` `claudeUrl(CLAUDE_PROMPT)`, `target="_blank"` and `rel="noreferrer"`.
- **prompt**: `CLAUDE_PROMPT` is these lines joined with `\n`: `Search my email for the booking confirmations for one trip: flights, places to stay, trains, car hire and tickets.`, `Write the trip as JSON in exactly this format, with one entry in bookings for each booking, and reply with only the JSON:`, `IMPORT_EXAMPLE`, `Use type flight, stay, train, car, activity or other. Write dates as YYYY-MM-DD and times as HH:MM in 24-hour time. Set booked to false for anything not booked yet.`
- **one-status**: the page has one status line, shared by restore, import and copy: each new result replaces the last.

## Out of scope
Reading the backup (the page does that through `onRestore`).
