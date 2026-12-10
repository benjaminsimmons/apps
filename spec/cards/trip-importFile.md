# trip importFile.ts

**File:** `src/trip/importFile.ts`
**Tests:** `tests/trip-importFile.test.ts`
**Depends on:** `src/trip/types.ts`, `src/trip/trips.ts`, `src/trip/bookings.ts`, `src/trip/views.ts`

## Purpose
Brings in one trip and its bookings from the short import format that Claude (or a person) writes after reading
booking emails. Every booking goes through the same checks as the booking form.

## Interface
```ts
import type { TripData } from './types.ts'

export const BAD_IMPORT = 'This is not a trip to import. Check it follows the import format below.'

export const IMPORT_EXAMPLE: string

export interface ImportResult {
  data: TripData
  tripId: string
  count: number
}

export function importTrip(data: TripData, text: string, now: Date, makeId: () => string): ImportResult
```

## Rules
- **example**: `IMPORT_EXAMPLE` is `JSON.stringify` (with 2-space indent) of `{ trip: { name: 'Lisbon', start: '2027-01-22', end: '2027-01-25' }, bookings: [{ type: 'flight', title: 'Flight to Lisbon', date: '2027-01-22', time: '07:40', place: 'Heathrow Terminal 5', ref: 'ABC123', notes: '', booked: true }] }`.
- **shape**: the text must be JSON with an object `trip` whose `name`, `start` and `end` are strings, and an array `bookings` whose every entry is an object and not `null` (check `typeof b === 'object' && b !== null && !Array.isArray(b)`); otherwise `importTrip` throws `new TripError(BAD_IMPORT)`, before anything is added.
- **trip**: when a live trip (from `liveTrips`) has the same name (compared trimmed and ignoring case) and the same `start` and `end`, the bookings go into it; otherwise a new trip is made with `addTrip(data, name, start, end, now, makeId())`, so its checks apply.
- **bookings**: each booking is added with `addBooking(data, tripId, input, now, makeId())`, where `input` takes `type` when it is one of `BOOKING_TYPES` and `'other'` otherwise; `title`, `date`, `time`, `place`, `ref` and `notes` as strings (`''` when missing); and `booked` as given when it is a boolean, `true` otherwise.
- **no-repeats**: a booking whose `type`, trimmed `title`, `date` and `time` (after the defaults above) match a live booking already in that trip is skipped, so importing the same trip twice adds nothing the second time. Skipped bookings are not counted, and still use no id from `makeId`.
- **all-or-nothing**: when any check fails, the `TripError` from `addTrip` or `addBooking` is thrown, its message starting with `Booking <n>: ` (counting from 1) for a booking, and nothing is imported, because the caller keeps the data it passed in.
- **result**: `importTrip` returns the new data, the trip's id and the number of bookings added (not counting skipped ones).

## Out of scope
The full backup file (`transfer.ts`).
