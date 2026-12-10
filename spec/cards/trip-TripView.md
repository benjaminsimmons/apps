# trip TripView.tsx

**File:** `src/trip/TripView.tsx`
**Tests:** `tests/trip-TripView.test.tsx`
**Depends on:** `src/shared/Icon.tsx`, `src/trip/types.ts`, `src/trip/views.ts`

## Purpose
A trip's page, as in the approved mockup: the trip's name with a countdown chip and an Add booking button, its
dates, a warning line for what is still to book, then the itinerary day by day with each booking's time, icon,
title and reference. The trip options and to-do list come after, as children.

## Interface
```ts
import type { JSX, ReactNode } from 'react'
import type { IconName } from '../shared/Icon.tsx'
import type { BookingType, DateString, Trip, TripData } from './types.ts'

export const TYPE_ICONS: Record<BookingType, IconName>

export interface TripViewProps {
  data: TripData
  trip: Trip
  today: DateString
  /** The booking open in the form, if any. */
  selectedId: string | null
  /** Opens the form for a new booking on that day. */
  onAddBooking: (date: DateString) => void
  onOpenBooking: (id: string) => void
  children?: ReactNode
}

export function TripView(props: TripViewProps): JSX.Element
```

## Rules
- **icons**: `TYPE_ICONS` is `{ flight: 'plane', stay: 'bed', train: 'train', car: 'car', activity: 'ticket', other: 'pin' }`.
- **section**: a `<section className="trip" aria-labelledby="view-title">`.
- **head**: first a `<div className="trip-head">` holding `<h1 id="view-title">` with the trip's name, `<span className="countdown">` with `countdown(trip, today)`, and a `type="button"` button reading `Add booking` (after `<Icon name="plus" />`) that calls `onAddBooking(first day)`, where the first day is `today` when `today` is within the trip, otherwise `trip.start`.
- **dates**: then `<p className="dates">` with `dateRange(trip)`.
- **still-to-book**: when `stillToBook(data, trip.id)` is not empty, `<p className="still-to-book">` holding `<strong>Still to book:</strong>`, a space, then each booking as `title (day label)` joined with `, `. Example: `Still to book: Hotel for the last night (Sun 24 Jan)`. Nothing when there is none.
- **itinerary**: then `<ol className="itinerary">` with one `<li className="day">` per `itinerary(data, trip)` day, holding `<h2>` with the day's `label`, then either `<p className="empty">` reading `Nothing booked.`, or `<ul className="bookings">` with one `<li>` per booking holding one `type="button"` button `className="booking"`, with `aria-current="true"` when its id is `selectedId`, that calls `onOpenBooking(booking.id)`.
- **booking-row**: each booking button holds, in order: `<span className="time">` with the time, or `Any time` when it has none; `<Icon name={TYPE_ICONS[booking.type]} />`; `<span className="title">` with the title; `<span className="ref">` with the reference, only when it is not `''`; and `<span className="to-book">` reading `To book`, only when `booked` is false.
- **children**: `children` come last, after the `</ol>`.

## Shape
```tsx
const row = (b: Booking) => (
  <li key={b.id}>
    <button type="button" className="booking" aria-current={b.id === props.selectedId ? 'true' : undefined} onClick={() => props.onOpenBooking(b.id)}>
      <span className="time">{b.time === '' ? 'Any time' : b.time}</span>
      <Icon name={TYPE_ICONS[b.type]} />
      <span className="title">{b.title}</span>
      {b.ref !== '' && <span className="ref">{b.ref}</span>}
      {!b.booked && <span className="to-book">To book</span>}
    </button>
  </li>
)
```
`Booking` is imported as a type from `./types.ts`.

## Out of scope
The booking form, the trip options and the to-do list (the page passes them in).
