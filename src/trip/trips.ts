import type { DateString, TripData } from './types.ts'
import { TripError } from './types.ts'
import { isValidDate, addDays } from '../planner/dates.ts'
import { live, touch } from '../shared/records.ts'

export const TRIP_NAME_BLANK = 'Give the trip a name.'
export const TRIP_NAME_LONG = 'Keep the trip name under 100 characters.'
export const TRIP_DATES = 'Enter the first and last day of the trip.'
export const END_BEFORE_START = 'The trip must end on or after the day it starts.'
export const TRIP_TOO_LONG = 'A trip can be at most 60 days long.'
export const NO_TRIP = 'That trip no longer exists.'
export const TODO_BLANK = 'Write what needs doing.'

function checkTrip(name: string, start: DateString, end: DateString): void {
  if (!name.trim()) {
    throw new TripError(TRIP_NAME_BLANK)
  }
  if (name.trim().length > 100) {
    throw new TripError(TRIP_NAME_LONG)
  }
  if (!isValidDate(start) || !isValidDate(end)) {
    throw new TripError(TRIP_DATES)
  }
  if (end < start) {
    throw new TripError(END_BEFORE_START)
  }
  if (addDays(start, 59) < end) {
    throw new TripError(TRIP_TOO_LONG)
  }
}

export function addTrip(data: TripData, name: string, start: DateString, end: DateString, now: Date, id: string): TripData {
  checkTrip(name, start, end)
  
  const trimmedName = name.trim()
  
  return {
    ...data,
    trips: [
      ...data.trips,
      {
        id,
        name: trimmedName,
        start,
        end,
        updatedAt: now.toISOString(),
      }
    ]
  }
}

export function updateTrip(data: TripData, id: string, name: string, start: DateString, end: DateString, now: Date): TripData {
  checkTrip(name, start, end)
  
  const trimmedName = name.trim()
  
  const liveTrips = live(data.trips)
  const tripIndex = liveTrips.findIndex(t => t.id === id)
  if (tripIndex === -1) {
    throw new TripError(NO_TRIP)
  }
  
  const updatedTrips = [...data.trips]
  updatedTrips[tripIndex] = touch({
    ...updatedTrips[tripIndex],
    name: trimmedName,
    start,
    end,
  }, now)
  
  return {
    ...data,
    trips: updatedTrips
  }
}

export function deleteTrip(data: TripData, id: string, now: Date): TripData {
  const liveTrips = live(data.trips)
  const tripIndex = liveTrips.findIndex(t => t.id === id)
  if (tripIndex === -1) {
    throw new TripError(NO_TRIP)
  }
  
  const updatedTrips = [...data.trips]
  updatedTrips[tripIndex] = touch({
    ...updatedTrips[tripIndex],
    deleted: true
  }, now)
  
  const updatedBookings = data.bookings.map(b => 
    b.tripId === id ? touch({ ...b, deleted: true }, now) : b
  )
  
  const updatedTodos = data.todos.map(t => 
    t.tripId === id ? touch({ ...t, deleted: true }, now) : t
  )
  
  return {
    ...data,
    trips: updatedTrips,
    bookings: updatedBookings,
    todos: updatedTodos
  }
}

export function addTodo(data: TripData, tripId: string, title: string, now: Date, id: string): TripData {
  const trimmedTitle = title.trim()
  if (!trimmedTitle) {
    throw new TripError(TODO_BLANK)
  }
  
  const liveTrips = live(data.trips)
  if (!liveTrips.some(t => t.id === tripId)) {
    throw new TripError(NO_TRIP)
  }
  
  return {
    ...data,
    todos: [
      ...data.todos,
      {
        id,
        tripId,
        title: trimmedTitle,
        done: false,
        updatedAt: now.toISOString(),
      }
    ]
  }
}

export function toggleTodo(data: TripData, id: string, now: Date): TripData {
  const todoIndex = data.todos.findIndex(t => t.id === id)
  if (todoIndex === -1) {
    return data
  }
  
  const updatedTodos = [...data.todos]
  updatedTodos[todoIndex] = touch({
    ...updatedTodos[todoIndex],
    done: !updatedTodos[todoIndex].done,
  }, now)
  
  return {
    ...data,
    todos: updatedTodos
  }
}

export function deleteTodo(data: TripData, id: string, now: Date): TripData {
  const todoIndex = data.todos.findIndex(t => t.id === id)
  if (todoIndex === -1) {
    return data
  }
  
  const updatedTodos = [...data.todos]
  updatedTodos[todoIndex] = touch({
    ...updatedTodos[todoIndex],
    deleted: true,
  }, now)
  
  return {
    ...data,
    todos: updatedTodos
  }
}
