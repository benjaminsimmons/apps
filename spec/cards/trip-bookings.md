# trip bookings.ts

**File:** `src/trip/bookings.ts`
**Tests:** `tests/trip-bookings.test.ts`
**Depends on:** `src/shared/records.ts`, `src/planner/dates.ts`, `src/trip/types.ts`, `src/trip/trips.ts`

## Purpose
Adding, changing and deleting a trip's bookings: flights, stays, trains, cars and activities, each on a day of the
trip with an optional time, and each either booked or still to book.

## Interface
```ts
import type { BookingType, DateString, TripData } from './types.ts'

/** What the booking form gives. */
export interface BookingInput {
  type: BookingType
  title: string
  date: DateString
  time: string
  place: string
  ref: string
  notes: string
  booked: boolean
}

export const BOOKING_TITLE_BLANK = 'Give the booking a title.'
export const BOOKING_DATE = 'Enter the date of the booking.'
export const BOOKING_OUTSIDE = 'Pick a date between the first and last day of the trip.'
export const BOOKING_TIME = 'Enter the time as hours and minutes, for example 07:40.'
export const NO_BOOKING = 'That booking no longer exists.'

export function blankBooking(date: DateString): BookingInput
export function addBooking(data: TripData, tripId: string, input: BookingInput, now: Date, id: string): TripData
export function updateBooking(data: TripData, id: string, input: BookingInput, now: Date): TripData
export function deleteBooking(data: TripData, id: string, now: Date): TripData
```

## Rules
- **blank**: `blankBooking('2027-01-22')` gives `{ type: 'flight', title: '', date: '2027-01-22', time: '', place: '', ref: '', notes: '', booked: true }`.
- **check**: `addBooking` and `updateBooking` check, in this order: the trip is live (`TripError(NO_TRIP)` from `trips.ts`; for `updateBooking`, the trip is the booking's own `tripId`); the title is trimmed and not blank (`BOOKING_TITLE_BLANK`); the date passes `isValidDate` (`BOOKING_DATE`); the date is from the trip's `start` to its `end`, both included (`BOOKING_OUTSIDE`); the time is `''` or matches `/^([01]\d|2[0-3]):[0-5]\d$/` (`BOOKING_TIME`). Each failure throws `new TripError(<message>)`.
- **tidy**: first make a trimmed copy of the input (`title`, `place`, `ref`, `notes` and `time` each `.trim()`ed), then run every check of **check** on that trimmed copy, and save the trimmed copy. So `' 10:30 '` passes the time check and is saved as `'10:30'`.
- **own-types**: `BookingInput` is declared and exported in this file, `bookings.ts`, exactly as in the Interface; it is never imported from `./types.ts`. The file's imports are these lines, with `TripError` a value import (it is thrown with `new`), never inside `import type`:
  ```ts
  import { TripError } from './types.ts'
  import type { Booking, BookingType, DateString, TripData } from './types.ts'
  import { NO_TRIP } from './trips.ts'
  import { isValidDate } from '../planner/dates.ts'
  ```
  plus whatever the file uses from `../shared/records.ts`.
- **add**: `addBooking` appends `{ id, tripId, ...tidied input, updatedAt: now.toISOString() }` to `bookings`, with the fields in any order.
- **by-id**: every change finds its record by id in the full list (`data.bookings.map((r) => r.id === id ? … : r)` or `findIndex` on `data.bookings` itself), never by its position in `live(...)`, because the full list also holds deleted records and the two positions differ once anything is deleted. A deleted record counts as missing.
- **update**: `updateBooking` replaces every input field of the live booking with that id (keeping `id` and `tripId`) and touches it with `now`. No live booking with that id throws `TripError(NO_BOOKING)`, checked before the other checks. A deleted booking is not live: find it with `data.bookings.find((b) => b.id === id && b.deleted !== true)`, so updating a booking after `deleteBooking` throws `NO_BOOKING`.
- **delete**: `deleteBooking` marks that booking `deleted: true` and touches it with `now`.

## Out of scope
Sorting and the itinerary (`views.ts`).
