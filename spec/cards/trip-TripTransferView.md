# trip TripTransferView.tsx

**File:** `src/trip/TripTransferView.tsx`
**Tests:** `tests/trip-TripTransferView.test.tsx`
**Depends on:** `src/shared/askClaude.ts`, `src/trip/importFile.ts`

## Purpose
Backup and restore for every trip, and bringing a trip in from the import format, which Claude can write after
reading booking emails.

## Interface
```ts
import type { JSX, ReactNode } from 'react'

export interface TripTransferViewProps {
  onExport: () => void
  /** The number of trips restored, or null when the file is not a backup (the page then shows why). */
  onRestore: (text: string) => number | null
  /** The trip and its number of bookings, or null when the text could not be imported (the page shows why). */
  onImport: (text: string) => { tripId: string; count: number } | null
  /** Why the last restore or import failed (the page's message), or '' when nothing failed. */
  message: string
  /** The "Ask an AI" panel, shown first on the page when given. */
  aiPanel?: ReactNode
}

export const CLAUDE_PROMPT: string
export const IMPORT_EMPTY = 'Paste a trip into the box first.'

export function TripTransferView(props: TripTransferViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Import and export`.
- **backup**: `<h2>` reading `Back up`, a `<p>` reading `Download a copy of every trip, with its bookings and to-dos. Keep it somewhere safe, such as your email or a cloud folder.`, and a `type="button"` button `Download backup` that calls `onExport`.
- **restore-pick**: `<h2>` reading `Restore a backup`, a `<p>` reading `Every trip in the backup comes back as it was. Trips you have here that are not in the backup are kept.`, a visible `<label htmlFor="trip-restore-file">` reading `Choose a backup file` and `<input id="trip-restore-file" type="file" accept=".json,application/json">`. Choosing a file reads it with `file.text()` and keeps the text and the file's name; it does not restore yet. The input is then emptied (`event.target.value = ''`).
- **restore-confirm**: while a file is waiting, a `<div className="confirm">` shows a `<p>` reading `Restore the trips in ` + the file name + `?`, a `type="button"` button `Restore backup` and a `type="button"` button `Cancel` with `className="secondary"`. `Restore backup` calls `onRestore(text)`; when that gives a number `n`, the result line reads `Backup restored: 1 trip.` or `Backup restored: n trips.`; when it gives null, the result line shows the failure (rule failed). Either button closes the confirmation.
- **import**: `<h2>` reading `Import a trip`, a `<p>` reading `Paste a trip written in the import format, for example by Claude after reading your booking emails.`, a visible `<label htmlFor="trip-import">` reading `Paste to import`, `<textarea id="trip-import" rows={6}>`, and a `type="button"` button `Import trip`. It calls `onImport(text)`; when that is not null the box is emptied and the result line reads `Trip imported with 1 booking.` or `Trip imported with n bookings.`; when it gives null, the box keeps its text and the result line shows the failure (rule failed).
- **import-empty**: when the box is blank or only spaces, `Import trip` does not call `onImport`; the result line shows `IMPORT_EMPTY` as a failure, in `<p role="alert" className="message">`.
- **format**: then a `<details>` with `<summary>` reading `The import format`, a `<pre>` with `IMPORT_EXAMPLE`, and a `<p>` reading `type is flight, stay, train, car, activity or other. Dates are year-month-day and times are 24-hour, such as 07:40. Set booked to false for anything still to book.`
- **ask-claude**: `<h2>` reading `Ask Claude to bring bookings in`, a `<p>` reading `Claude can read your booking emails and write them in the import format. Copy the prompt, give it to Claude, then paste Claude's answer into the box above.`, a `type="button"` button `Copy prompt for Claude` that calls `navigator.clipboard.writeText(CLAUDE_PROMPT)` and then shows `Prompt copied. Paste it into Claude.` on the result line, or `Copying did not work. Use Open Claude instead.` when that rejects or `navigator.clipboard` is missing; and a link `Open Claude` with `href` `claudeUrl(CLAUDE_PROMPT)`, `target="_blank"` and `rel="noreferrer"`.
- **prompt**: `CLAUDE_PROMPT` is these lines joined with `\n`: `Search my email for the booking confirmations for one trip: flights, places to stay, trains, car hire and tickets.`, `Write the trip as JSON in exactly this format, with one entry in bookings for each booking, and reply with only the JSON:`, `IMPORT_EXAMPLE`, `Use type flight, stay, train, car, activity or other. Write dates as YYYY-MM-DD and times as HH:MM in 24-hour time. Set booked to false for anything not booked yet.`
- **result-here**: the result line sits straight after what was pressed, so it is on screen on a phone: for restore, straight after the restore `<input>` (and the confirmation, when open); for import, straight after the `Import trip` button; for copy, straight after the `Open Claude` link. Nothing else shows under `<h1>`.
- **ai-panel**: when `aiPanel` is given it is rendered straight after the `<h1>`, as `{props.aiPanel}`, before `Back up` ("Apps: the Ask an AI panel in every app, adding Planner and Trip planner").
- **one-status**: the page has one result line, shared by restore, import and copy: each new result replaces the last, and moves to where it was pressed.
- **failed**: a failed restore or import shows `props.message` (the page's reason, such as the import format error) on the result line in `<p role="alert" className="message">`, read at render time, since the page sets it during the call; when `props.message` is `''` nothing shows. Success and copy results are `<p role="status">`.
- **schema-link**: straight after the backup button(s) and before the `Restore a backup` heading, `<h2>` reading `For AI assistants and other apps`, a `<p>` reading `This app's backup file follows a published format, so an AI assistant or another app can write a file that this app restores. Give it this link:`, and a link reading `The file format (JSON Schema)` with `href` `import.meta.env.BASE_URL + 'schemas/trip.schema.json'`, `target="_blank"` and `rel="noreferrer"`.

## Shape
```tsx
type Spot = 'restore' | 'import' | 'copy'
/** text null means the failure is props.message. */
const [result, setResult] = useState<{ at: Spot; text: string | null; failed: boolean } | null>(null)

function line(at: Spot): JSX.Element | null {
  if (result === null || result.at !== at) return null
  if (!result.failed) return <p role="status">{result.text}</p>
  const text = result.text ?? props.message
  return text === '' ? null : <p role="alert" className="message">{text}</p>
}
```
`{line('restore')}` goes after the confirmation (or the input when no confirmation is open), `{line('import')}`
straight after the `Import trip` button, `{line('copy')}` straight after the `Open Claude` link.
A null from `onImport` or `onRestore` sets `{ at, text: null, failed: true }`; a blank box sets
`{ at: 'import', text: IMPORT_EMPTY, failed: true }`.
Imports, exactly these three lines and no others:
```ts
import { useState, type ChangeEvent, type JSX, type ReactNode } from 'react'
import { claudeUrl } from '../shared/askClaude.ts'
import { IMPORT_EXAMPLE } from './importFile.ts'
```
`IMPORT_EMPTY` is declared and exported in this file, with `export const`; it is not in `importFile.ts`, so never import it.
Each of `{line('restore')}`, `{line('import')}` and `{line('copy')}` appears exactly once in the JSX; nothing is
rendered between `Download backup` and the `Restore a backup` heading.
Copy results, worked or not, are `failed: false`, so both show as `<p role="status">`; write it exactly so:
```tsx
function copyPrompt(): void {
  const copied = (text: string) => setResult({ at: 'copy', text, failed: false })
  if (!navigator.clipboard) { copied(COPY_FAILED); return }
  navigator.clipboard.writeText(CLAUDE_PROMPT).then(() => copied('Prompt copied. Paste it into Claude.'), () => copied(COPY_FAILED))
}
```
with `const COPY_FAILED = 'Copying did not work. Use Open Claude instead.'` (not exported).
The page starts `<h1 id="view-title">Import and export</h1>` then `{props.aiPanel}`, then the backup part.
The backup and restore part of the JSX is exactly this, with `{line('restore')}` after the input and confirmation,
never after `Download backup`:
```tsx
<h2>Back up</h2>
<p>Download a copy of every trip, with its bookings and to-dos. Keep it somewhere safe, such as your email or a cloud folder.</p>
<button type="button" onClick={props.onExport}>Download backup</button>
<h2>Restore a backup</h2>
<p>Every trip in the backup comes back as it was. Trips you have here that are not in the backup are kept.</p>
<label htmlFor="trip-restore-file">Choose a backup file</label>
<input id="trip-restore-file" type="file" accept=".json,application/json" onChange={pickBackup} />
{waiting !== null && (
  <div className="confirm">…</div>
)}
{line('restore')}
```
`export function TripTransferView` is written as an exported function declaration.

## Hooks
Every `useState` call is inside `TripTransferView`, at its top; none at the top level of the file.

## Out of scope
Reading the backup (the page does that through `onRestore`).
