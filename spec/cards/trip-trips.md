# trip trips.ts

**File:** `src/trip/trips.ts`
**Tests:** `tests/trip-trips.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/dates.ts`, `src/trip/types.ts`

## Purpose
Making, changing and deleting trips, and a trip's to-do list. Every function takes the data and returns new data;
it never changes what it was given. A mistake throws a `TripError` whose message is shown to the user.

## Interface
```ts
import type { DateString, TripData } from './types.ts'

export const TRIP_NAME_BLANK = 'Give the trip a name.'
export const TRIP_NAME_LONG = 'Keep the trip name under 100 characters.'
export const TRIP_DATES = 'Enter the first and last day of the trip.'
export const END_BEFORE_START = 'The trip must end on or after the day it starts.'
export const TRIP_TOO_LONG = 'A trip can be at most 60 days long.'
export const NO_TRIP = 'That trip no longer exists.'
export const TODO_BLANK = 'Write what needs doing.'

export function addTrip(data: TripData, name: string, start: DateString, end: DateString, now: Date, id: string): TripData
export function updateTrip(data: TripData, id: string, name: string, start: DateString, end: DateString, now: Date): TripData
export function deleteTrip(data: TripData, id: string, now: Date): TripData
export function addTodo(data: TripData, tripId: string, title: string, now: Date, id: string): TripData
export function toggleTodo(data: TripData, id: string, now: Date): TripData
export function deleteTodo(data: TripData, id: string, now: Date): TripData
```

## Rules
- **check-trip**: `addTrip` and `updateTrip` check, in this order: the name is trimmed and must not be blank (`TRIP_NAME_BLANK`) and must be at most 100 characters (`TRIP_NAME_LONG`); both dates must pass `isValidDate` (`TRIP_DATES`); `end` must not be before `start` (`END_BEFORE_START`; dates compare as strings); the trip is at most 60 days counting both ends, so `addDays(start, 59)` must not be before `end` (`TRIP_TOO_LONG`). Each failure throws `new TripError(<message>)`.
- **add-trip**: `addTrip` appends `{ id, name: trimmed name, start, end, updatedAt: now.toISOString() }` to `trips`.
- **by-id**: every change finds its record by id in the full list (`data.trips.map((r) => r.id === id ? … : r)` or `findIndex` on `data.trips` itself), never by its position in `live(...)`, because the full list also holds deleted records and the two positions differ once anything is deleted. A deleted record counts as missing.
- **update-trip**: `updateTrip` replaces the live trip's name (trimmed), start and end and sets `updatedAt` with `touch(trip, now)`; when there is no live trip with that id it throws `TripError(NO_TRIP)`. The checks of **check-trip** run first.
- **delete-trip**: `deleteTrip` marks the trip and every booking and to-do with that `tripId` `deleted: true`, each touched with `now`. Nothing is removed from the lists.
- **add-todo**: `addTodo` trims the title; blank throws `TripError(TODO_BLANK)`; a trip that is not live throws `TripError(NO_TRIP)`; otherwise it appends `{ id, tripId, title, done: false, updatedAt: now.toISOString() }` to `todos`.
- **toggle-todo**: `toggleTodo` flips `done` on that to-do and touches it. An unknown id changes nothing.
- **delete-todo**: `deleteTodo` marks that to-do `deleted: true` and touches it.
- **live**: a record is live when `deleted` is not true. A deleted trip cannot be updated or given to-dos.

## Shape
The whole file, exactly; only the dates import differs from the file as it stands:
```ts
import type { DateString, TripData } from './types.ts'
import { TripError } from './types.ts'
import { isValidDate, addDays } from '../shared/dates.ts'
import { touch, live } from '../shared/records.ts'

export const TRIP_NAME_BLANK = 'Give the trip a name.'
export const TRIP_NAME_LONG = 'Keep the trip name under 100 characters.'
export const TRIP_DATES = 'Enter the first and last day of the trip.'
export const END_BEFORE_START = 'The trip must end on or after the day it starts.'
export const TRIP_TOO_LONG = 'A trip can be at most 60 days long.'
export const NO_TRIP = 'That trip no longer exists.'
export const TODO_BLANK = 'Write what needs doing.'

function checkTrip(name: string, start: DateString, end: DateString): void {
  name = name.trim()
  if (!name) throw new TripError(TRIP_NAME_BLANK)
  if (name.length > 100) throw new TripError(TRIP_NAME_LONG)
  if (!isValidDate(start) || !isValidDate(end)) throw new TripError(TRIP_DATES)
  if (end < start) throw new TripError(END_BEFORE_START)
  if (addDays(start, 59) < end) throw new TripError(TRIP_TOO_LONG)
}

export function addTrip(data: TripData, name: string, start: DateString, end: DateString, now: Date, id: string): TripData {
  checkTrip(name, start, end)
  
  const trip = {
    id,
    name: name.trim(),
    start,
    end,
    updatedAt: now.toISOString()
  }
  
  return {
    ...data,
    trips: [...data.trips, trip]
  }
}

export function updateTrip(data: TripData, id: string, name: string, start: DateString, end: DateString, now: Date): TripData {
  checkTrip(name, start, end)
  
  const index = data.trips.findIndex(trip => trip.id === id)
  if (index === -1) throw new TripError(NO_TRIP)
  
  const trip = data.trips[index]
  if (trip.deleted) throw new TripError(NO_TRIP)
  
  const updatedTrip = {
    ...trip,
    name: name.trim(),
    start,
    end,
    updatedAt: now.toISOString()
  }
  
  const trips = [...data.trips]
  trips[index] = updatedTrip
  
  return {
    ...data,
    trips
  }
}

export function deleteTrip(data: TripData, id: string, now: Date): TripData {
  const index = data.trips.findIndex(trip => trip.id === id)
  if (index === -1) throw new TripError(NO_TRIP)
  
  const trip = data.trips[index]
  if (trip.deleted) throw new TripError(NO_TRIP)
  
  const updatedTrip = touch({ ...trip, deleted: true }, now)
  
  const trips = [...data.trips]
  trips[index] = updatedTrip
  
  const bookings = data.bookings.map(b => b.tripId === id ? touch({ ...b, deleted: true }, now) : b)
  const todos = data.todos.map(t => t.tripId === id ? touch({ ...t, deleted: true }, now) : t)
  
  return {
    ...data,
    trips,
    bookings,
    todos
  }
}

export function addTodo(data: TripData, tripId: string, title: string, now: Date, id: string): TripData {
  title = title.trim()
  if (!title) throw new TripError(TODO_BLANK)
  
  const liveTrips = live(data.trips)
  const trip = liveTrips.find(t => t.id === tripId)
  if (!trip) throw new TripError(NO_TRIP)
  
  const todo = {
    id,
    tripId,
    title,
    done: false,
    updatedAt: now.toISOString()
  }
  
  return {
    ...data,
    todos: [...data.todos, todo]
  }
}

export function toggleTodo(data: TripData, id: string, now: Date): TripData {
  const index = data.todos.findIndex(todo => todo.id === id)
  if (index === -1) return data
  
  const todo = data.todos[index]
  if (todo.deleted) return data
  
  const updatedTodo = touch({
    ...todo,
    done: !todo.done
  }, now)
  
  const todos = [...data.todos]
  todos[index] = updatedTodo
  
  return {
    ...data,
    todos
  }
}

export function deleteTodo(data: TripData, id: string, now: Date): TripData {
  const index = data.todos.findIndex(todo => todo.id === id)
  if (index === -1) return data
  
  const todo = data.todos[index]
  if (todo.deleted) return data
  
  const updatedTodo = touch({
    ...todo,
    deleted: true
  }, now)
  
  const todos = [...data.todos]
  todos[index] = updatedTodo
  
  return {
    ...data,
    todos
  }
}
```

## Out of scope
Bookings (`bookings.ts`), sorting and display (`views.ts`).
