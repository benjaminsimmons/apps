import type { DateString, TripData } from './types.ts'
import { TripError } from './types.ts'
import { isValidDate, addDays } from '../planner/dates.ts'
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
