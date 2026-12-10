# trip BookingForm.tsx

**File:** `src/trip/BookingForm.tsx`
**Tests:** `tests/trip-BookingForm.test.tsx`
**Depends on:** `src/trip/types.ts`, `src/trip/bookings.ts`, `src/trip/EmailPaste.tsx`

## Purpose
The form for adding or changing a booking. It opens beside the itinerary on a computer and over it on a phone,
in the same panel as the Planner's task details.

## Interface
```ts
import type { JSX } from 'react'
import type { BookingInput } from './bookings.ts'
import type { Booking, DateString, Trip } from './types.ts'

export interface BookingFormProps {
  trip: Trip
  /** The booking being changed, or null for a new one. */
  booking: Booking | null
  /** The day a new booking starts on. */
  date: DateString
  readEmail: ((email: string) => Promise<Partial<BookingInput>>) | null
  /** True when the booking was saved. */
  onSave: (input: BookingInput) => boolean
  onDelete: () => void
  onClose: () => void
  /** The app's message, such as why a save failed, shown inside the form so it is seen on a phone. '' when none. */
  message: string
}

export function BookingForm(props: BookingFormProps): JSX.Element
```

## Rules
- **panel**: an `<aside className="detail" aria-labelledby="booking-title">` starting with `<h2 id="booking-title">` reading `Add booking` for a new one or `Change booking` otherwise, then, when `message` is not `''`, `<p role="alert" className="message">` with it, then `<EmailPaste readEmail={readEmail} onFill={…} />`.
- **fields**: then a `<form className="detail-form">` with these fields, each in a `<div className="field">` with a visible `<label htmlFor>`, starting from the booking's values (a new booking starts from `blankBooking(date)`), with no `required` attribute: `Type` (`<select id="booking-type">`, one `<option value={type}>` per `BOOKING_TYPES` showing `TYPE_LABELS[type]`), `Title` (`<input id="booking-title-input" type="text" autoComplete="off">`), `Date` (`<input id="booking-date" type="date">` with `min={trip.start}` and `max={trip.end}`), `Time` (`<input id="booking-time" type="time">`), `Place` (`<input id="booking-place" type="text">`), `Booking reference` (`<input id="booking-ref" type="text" autoComplete="off">`), `Notes` (`<textarea id="booking-notes">`).
- **booked**: then a `<div className="check">` with `<input type="checkbox" id="booking-booked">` checked when `booked` is true, and `<label htmlFor="booking-booked">` reading `Already booked (untick if it is still to book)`.
- **fill**: `onFill(fields)` from `EmailPaste` sets each field it gives and leaves the rest as they are.
- **save**: the form ends with `<button type="submit">` reading `Save booking`. Submitting calls `preventDefault()` and `onSave` with every field (`BookingInput`).
- **buttons**: after the form, `type="button"` buttons: `Delete booking` with `className="danger"`, only for an existing booking, which first shows a `<p>` reading `Delete this booking?`, a `danger` button `Yes, delete it` that calls `onDelete`, and a `secondary` button `Keep it`; (`Close` is not here: see **close-top**).
- **react-only**: the file's React import is exactly `import { useState, type FormEvent, type JSX, type KeyboardEvent } from 'react'`. Escape is handled only by React's `onKeyDown={onKeyDown}` prop on the `<aside>`, as in the Shape; never `useEffect`, `document.querySelector` or `addEventListener`.
- **close-top**: the panel's first button is `Close` (`type="button"`, `className="secondary"`), straight after the `<h2>` and before the message, so on a phone it is on the first screen; it is the only Close button.
- **close-blank**: when the fields differ from how they started and the title is blank, `Close` and Escape do not close and do not save: the panel shows `<p role="alert" className="message">` reading `BOOKING_TITLE_BLANK` (from `./bookings.ts`, `Give the booking a title.`) straight after the Close button, so the changes are not lost.
- **close-saves**: `Close`, and Escape pressed anywhere in the `<aside>`, never lose edits: when the fields differ from how they started and the title is not blank, it calls `onSave(fields)` first and calls `onClose` only when that returns true; when nothing changed it just calls `onClose`.

## Shape
```tsx
const [fields, setFields] = useState<BookingInput>(() => props.booking === null ? blankBooking(props.date) : {
  type: props.booking.type, title: props.booking.title, date: props.booking.date, time: props.booking.time,
  place: props.booking.place, ref: props.booking.ref, notes: props.booking.notes, booked: props.booking.booked,
})
const [start] = useState(() => JSON.stringify(fields))
const set = (key: keyof BookingInput, value: string | boolean) => setFields((f) => ({ ...f, [key]: value }))
const fill = (found: Partial<BookingInput>) => setFields((f) => ({ ...f, ...found }))
const [blank, setBlank] = useState(false)
const close = () => {
  if (JSON.stringify(fields) === start) { props.onClose(); return }
  if (fields.title.trim() === '') { setBlank(true); return }
  if (props.onSave(fields)) props.onClose()
}
// Straight after the <h2>:
//   <button type="button" className="secondary" onClick={close}>Close</button>
//   {blank && <p role="alert" className="message">{BOOKING_TITLE_BLANK}</p>}
// `import { BOOKING_TITLE_BLANK, blankBooking, type BookingInput } from './bookings.ts'`
const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
// <aside className="detail" aria-labelledby="booking-title" onKeyDown={onKeyDown}>
// Title: <input id="booking-title-input" type="text" autoComplete="off" value={fields.title} onChange={(e) => set('title', e.target.value)} />
// Booked: <input type="checkbox" id="booking-booked" checked={fields.booked} onChange={(e) => set('booked', e.target.checked)} />
```
`KeyboardEvent` and `FormEvent` are React's (`import { type FormEvent, type KeyboardEvent, useState } from 'react'`). The type select's change sets `type` with `e.target.value as BookingType`.

## Out of scope
Checking the fields (the data module does that and the page shows its message).
