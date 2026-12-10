# trip actions.ts

**File:** `src/trip/actions.ts`
**Tests:** `tests/trip-actions.test.ts`
**Depends on:** `src/trip/types.ts`, `src/trip/trips.ts`, `src/trip/bookings.ts`, `src/trip/transfer.ts`, `src/trip/importFile.ts`, `src/trip/useTrips.ts`

## Purpose
The Trip planner's actions, each one a call to `run` with a change from the data modules, so the page never
changes data itself.

## Interface
```ts
import type { BookingInput } from './bookings.ts'
import type { Change } from './useTrips.ts'

export interface TripActions {
  /** Gives the new trip's id, or null when a check failed. */
  addTrip(name: string, start: string, end: string): string | null
  updateTrip(id: string, name: string, start: string, end: string): boolean
  deleteTrip(id: string): boolean
  /** Gives the new booking's id, or null when a check failed. */
  addBooking(tripId: string, input: BookingInput): string | null
  updateBooking(id: string, input: BookingInput): boolean
  deleteBooking(id: string): boolean
  addTodo(tripId: string, title: string): boolean
  toggleTodo(id: string): boolean
  deleteTodo(id: string): boolean
  /** Merges a backup file in. Gives the number of live trips in the backup, or null when it is not a backup. */
  restore(text: string): number | null
  /** Brings in a trip from the import format. Gives the trip's id and the number of bookings, or null. */
  importTrip(text: string): { tripId: string; count: number } | null
}

export function tripActions(run: (change: Change) => boolean, makeId: () => string): TripActions
```

## Rules
- **add-trip**: `addTrip` makes one id with `makeId()` before calling `run`, runs `(d, now) => addTrip(d, name, start, end, now, id)`, and gives the id when `run` returns true, otherwise null.
- **update-delete**: `updateTrip`, `deleteTrip`, `updateBooking`, `deleteBooking`, `addTodo`, `toggleTodo` and `deleteTodo` each return what `run` returns, running the function of the same name from `trips.ts` or `bookings.ts` with `now`; `addTodo` makes its id with `makeId()`.
- **add-booking**: `addBooking` works like `addTrip`, with `addBooking(d, tripId, input, now, id)`.
- **restore**: `restore` runs `(d) => mergeData(d, parseJson(text))`. `parseJson` throws a `TripError`, so a bad file shows its message. It gives the number of trips in the backup that are not deleted when `run` returns true, otherwise null.
- **import**: `importTrip` runs `(d, now) => { const r = importTrip(d, text, now, makeId); … return r.data }`, keeping `r.tripId` and `r.count` from inside the change, and gives `{ tripId, count }` when `run` returns true, otherwise null. (Import the module's function under another name, `importTrip as importTripFile`, so the names do not clash.)

## Shape
`restore` and `importTrip` are written exactly like this; the parse and the import happen inside the change
given to `run`, so `run` catches the `TripError` and shows its message. Never wrap `run` in `try`.
```ts
restore(text) {
  let live = 0
  const ok = run((d) => {
    const backup = parseJson(text)
    live = backup.trips.filter((t) => t.deleted !== true).length
    return mergeData(d, backup)
  })
  return ok ? live : null
},
importTrip(text) {
  let tripId = ''
  let count = 0
  const ok = run((d, now) => {
    const r = importTripFile(d, text, now, makeId)
    tripId = r.tripId
    count = r.count
    return r.data
  })
  return ok ? { tripId, count } : null
},
```

## Out of scope
Showing messages (the hook does that).
