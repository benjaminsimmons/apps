# trip types.ts

**File:** `src/trip/types.ts`
**Tests:** `tests/trip-types.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/dates.ts`, `src/shared/savedPages.ts`

## Purpose
The shapes of the Trip planner's saved data: trips, their bookings and their to-dos, kept as three flat lists
so each record merges on its own across devices.

## Interface
```ts
import type { Rec } from '../shared/records.ts'
import type { DateString } from '../shared/dates.ts'
import type { SavedPage } from '../shared/savedPages.ts'

/** A calendar day written YYYY-MM-DD, declared once in `src/shared/dates.ts` and passed on here. */
export type { DateString }

export type BookingType = 'flight' | 'stay' | 'train' | 'car' | 'activity' | 'other'

export const BOOKING_TYPES: BookingType[] = ['flight', 'stay', 'train', 'car', 'activity', 'other']

export const TYPE_LABELS: Record<BookingType, string> = {
  flight: 'Flight', stay: 'Stay', train: 'Train', car: 'Car', activity: 'Activity', other: 'Other',
}

export interface Trip extends Rec {
  name: string
  start: DateString
  end: DateString
}

export interface Booking extends Rec {
  tripId: string
  type: BookingType
  title: string
  date: DateString
  /** `HH:MM` in 24-hour time, or `''` when the booking has no time. */
  time: string
  place: string
  ref: string
  notes: string
  /** False while it is still to book. */
  booked: boolean
}

export interface Todo extends Rec {
  tripId: string
  title: string
  done: boolean
}

export interface TripData {
  version: 1
  trips: Trip[]
  bookings: Booking[]
  todos: Todo[]
  /** Web pages Gemini built that were kept, from `../shared/savedPages.ts`. Missing in files saved before pages could be kept. */
  pages?: SavedPage[]
}

/** An error whose message is shown to the user as it is. */
export class TripError extends Error {}

export function emptyTrips(): TripData
```

## Rules
- **imports**: the file's only import lines are exactly `import type { Rec } from '../shared/records.ts'`, `import type { DateString } from '../shared/dates.ts'` and `import type { SavedPage } from '../shared/savedPages.ts'`, as in the Interface ("Apps: the Ask an AI panel in every app, adding Planner and Trip planner").
- **empty**: `emptyTrips()` gives `{ version: 1, trips: [], bookings: [], todos: [] }` (no `pages`), a new object each call.
- **error**: `TripError` extends `Error`; `new TripError('x').message` is `'x'` and it is `instanceof Error`.
- **types**: `BOOKING_TYPES` and `TYPE_LABELS` are exactly as in the Interface.

## Out of scope
Any logic beyond `emptyTrips`.
