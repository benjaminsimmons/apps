# trip EmailPaste.tsx

**File:** `src/trip/EmailPaste.tsx`
**Tests:** `tests/trip-EmailPaste.test.tsx`
**Depends on:** `src/trip/bookings.ts`

## Purpose
At the top of the booking form: paste a booking confirmation email and Gemini, with the user's own key, fills in
the form. The user checks the boxes before saving. Without a key the box says how to get one going.

## Interface
```ts
import type { JSX } from 'react'
import type { BookingInput } from './bookings.ts'

export interface EmailPasteProps {
  /** Asks Gemini about the email. Null when there is no Gemini key. Rejects with a message to show. */
  readEmail: ((email: string) => Promise<Partial<BookingInput>>) | null
  onFill: (fields: Partial<BookingInput>) => void
}

export const NO_KEY_TEXT = 'To fill this in from an email, add your own Gemini key in Settings. Without a key, type the details in the form below.'
export const FILLED_TEXT = 'Filled in from the email. Check each box before you save.'
export const PASTE_FIRST = 'Paste the email into the box first.'

export function EmailPaste(props: EmailPasteProps): JSX.Element
```

## Rules
- **details**: a `<details className="email-paste">` with `<summary>` reading `Fill in from an email`.
- **box**: inside, a visible `<label htmlFor="booking-email">` reading `Booking confirmation email` and `<textarea id="booking-email" rows={4}>`.
- **no-key**: when `readEmail` is null, a `<p>` reading `NO_KEY_TEXT` follows the box, and there is no button.
- **read**: otherwise a `type="button"` button with `className="secondary"` reading `Read the email`, or `Reading…` and `disabled` while waiting. Clicking it with only spaces in the box shows `PASTE_FIRST`; otherwise it calls `readEmail(text)`, then `onFill(fields)` and shows `FILLED_TEXT`; when the promise rejects, it shows the error's message instead (`e instanceof Error ? e.message : String(e)`).
- **status**: what it shows is one `<p role="status">` at the end of the `<details>`, only when there is something to show; it is cleared when the box's text changes.

## Shape
```tsx
const read = async () => {
  if (props.readEmail === null) return
  if (text.trim() === '') { setStatus(PASTE_FIRST); return }
  setReading(true)
  try {
    const fields = await props.readEmail(text)
    props.onFill(fields)
    setStatus(FILLED_TEXT)
  } catch (e) {
    setStatus(e instanceof Error ? e.message : String(e))
  } finally {
    setReading(false)
  }
}
```

## Out of scope
Calling Gemini (the page does that through `readEmail`).
