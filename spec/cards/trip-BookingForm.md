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
  /** True while the phone menu is open over the page, so Tab cannot reach the panel behind it. */
  inert?: boolean
}

export function BookingForm(props: BookingFormProps): JSX.Element
```

## Rules
- **panel**: an `<aside className="detail" aria-labelledby="booking-title" inert={props.inert === true}>` starting with `<h2 id="booking-title">` reading `Add booking` for a new one or `Change booking` otherwise, then the `Close` button (**close-top**), then, when there is a message to show, `<p role="alert" className="message">` with it, then `<EmailPaste readEmail={readEmail} onFill={…} />`. The message shown is `BOOKING_TITLE_BLANK` after a blank-title Close (**close-blank**), otherwise `message` when it is not `''`; never two.
- **fields**: then a `<form className="detail-form">` with these fields, each in a `<div className="field">` with a visible `<label htmlFor>`, starting from the booking's values (a new booking starts from `blankBooking(date)`), with no `required` attribute: `Type` (`<select id="booking-type">`, one `<option value={type}>` per `BOOKING_TYPES` showing `TYPE_LABELS[type]`), `Title` (`<input id="booking-title-input" type="text" autoComplete="off">`), `Date` (`<input id="booking-date" type="date">` with `min={trip.start}` and `max={trip.end}`), `Time` (`<input id="booking-time" type="time">`), `Place` (`<input id="booking-place" type="text">`), `Booking reference` (`<input id="booking-ref" type="text" autoComplete="off">`), `Notes` (`<textarea id="booking-notes">`).
- **booked**: then a `<div className="check">` with `<input type="checkbox" id="booking-booked">` checked when `booked` is true, and `<label htmlFor="booking-booked">` reading `Already booked (untick if it is still to book)`.
- **fill**: `onFill(fields)` from `EmailPaste` sets each field it gives and leaves the rest as they are.
- **save**: the form ends with `<button type="submit">` reading `Save booking`. Submitting calls `preventDefault()` and `onSave` with every field (`BookingInput`).
- **buttons**: after the form, `type="button"` buttons: `Delete booking` with `className="danger"`, only for an existing booking, which first shows a `<p>` reading `Delete this booking?`, a `danger` button `Yes, delete it` that calls `onDelete`, and a `secondary` button `Keep it`; (`Close` is not here: see **close-top**).
- **react-only**: the file's React import is exactly `import { useState, type FormEvent, type JSX, type KeyboardEvent } from 'react'`. Escape is handled only by React's `onKeyDown={onKeyDown}` prop on the `<aside>`, as in the Shape; never `useEffect`, `document.querySelector` or `addEventListener`.
- **close-top**: the panel's first button is `Close` (`type="button"`, `className="secondary"`), straight after the `<h2>` and before the message, so on a phone it is on the first screen; it is the only Close button.
- **close-blank**: when the fields differ from how they started and the title is blank, `Close` and Escape do not close and do not save: the panel's message (see **panel**) reads `BOOKING_TITLE_BLANK` (from `./bookings.ts`, `Give the booking a title.`), so the changes are not lost.
- **imports**: the file's imports are exactly: `import { useState, type FormEvent, type JSX, type KeyboardEvent } from 'react'`, `import { BOOKING_TITLE_BLANK, blankBooking, type BookingInput } from './bookings.ts'`, `import { EmailPaste } from './EmailPaste.tsx'` and `import type { Booking, DateString, Trip } from './types.ts'`, and no others. The Type select's `onChange` casts with `e.target.value as BookingInput['type']`; never write `BookingType` or `BOOKING_TYPES` in this file.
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
const shown = blank ? BOOKING_TITLE_BLANK : props.message
const [deleting, setDeleting] = useState(false)
// The top of the panel, exactly:
//   <h2 id="booking-title">{props.booking === null ? 'Add booking' : 'Change booking'}</h2>
//   <button type="button" className="secondary" onClick={close}>Close</button>
//   {shown !== '' && <p role="alert" className="message">{shown}</p>}
//   <EmailPaste readEmail={props.readEmail} onFill={fill} />
// After the </form>, exactly (Delete asks first; only the second button calls onDelete):
//   {props.booking !== null && (deleting ? (
//     <>
//       <p>Delete this booking?</p>
//       <button type="button" className="danger" onClick={props.onDelete}>Yes, delete it</button>
//       <button type="button" className="secondary" onClick={() => setDeleting(false)}>Keep it</button>
//     </>
//   ) : (
//     <button type="button" className="danger" onClick={() => setDeleting(true)}>Delete booking</button>
//   ))}
const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
// <aside className="detail" aria-labelledby="booking-title" inert={props.inert === true} onKeyDown={onKeyDown}>
// Title: <input id="booking-title-input" type="text" autoComplete="off" value={fields.title} onChange={(e) => set('title', e.target.value)} />
// Booked: <input type="checkbox" id="booking-booked" checked={fields.booked} onChange={(e) => set('booked', e.target.checked)} />
```
`KeyboardEvent` and `FormEvent` are React's (`import { type FormEvent, type KeyboardEvent, useState } from 'react'`). The type select's change sets `type` with `e.target.value as BookingType`.

## Out of scope
Checking the fields (the data module does that and the page shows its message).
