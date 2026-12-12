# trip views.ts

**File:** `src/trip/views.ts`
**Tests:** `tests/trip-views.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/dates.ts`, `src/trip/types.ts`

## Purpose
What the screens show, worked out from the data: the trips in order, a trip's countdown, its days, its
itinerary day by day, what is still to book, and its to-do list.

## Interface
```ts
import type { Booking, DateString, Todo, Trip, TripData } from './types.ts'

export interface Day {
  date: DateString
  /** For example `Fri 22 Jan`. */
  label: string
  bookings: Booking[]
}

export function daysBetween(from: DateString, to: DateString): number
export function liveTrips(data: TripData): Trip[]
export function tripLength(trip: Trip): number
export function dateRange(trip: Trip): string
export function countdown(trip: Trip, today: DateString): string
export function itinerary(data: TripData, trip: Trip): Day[]
export function stillToBook(data: TripData, tripId: string): Booking[]
export function tripTodos(data: TripData, tripId: string): Todo[]
```

## Rules
- **days-between**: `daysBetween(from, to)` is the whole number of days from one date to the other, worked out with `Date.UTC` so clock changes never matter; `daysBetween('2027-01-10', '2027-01-22')` is `12`, and it is negative when `to` is earlier.
- **live-trips**: `liveTrips` gives the trips that are not deleted, sorted by `start`, then by `name`.
- **length**: `tripLength(trip)` counts both ends: a trip from `2027-01-22` to `2027-01-25` is `4`.
- **range**: `dateRange` builds on `dayLabel` from `src/shared/dates.ts` and gives `'Fri 22 Jan to Mon 25 Jan 2027 · 4 days'`; a one-day trip gives `'Fri 22 Jan 2027 · 1 day'`.
- **countdown**: before the trip, `countdown` gives `'12 days to go'` (or `'1 day to go'` for one day); from the first to the last day, both included, `'Under way'`; after the last day, `'Finished'`.
- **itinerary**: one `Day` for every date from `start` to `end`, in order (stepping with `addDays`), each with `label` `dayLabel(date)` and that day's live bookings for the trip sorted by `time`, with bookings that have no time (`''`) first, then by `title`.
- **still-to-book**: the trip's live bookings with `booked` false, sorted by `date`, then `time`.
- **todos**: the trip's live to-dos, not-done ones first, each group in the order they are in the data.

## Shape
The imports, exactly:
```ts
import type { Booking, DateString, Todo, Trip, TripData } from './types.ts'
import { live } from '../shared/records.ts'
import { addDays, dayLabel, isValidDate } from '../shared/dates.ts'
```
`dayLabel` is imported, not written again and not exported from this file.

## Out of scope
Changing data, the date helpers themselves (`src/shared/dates.ts`).
