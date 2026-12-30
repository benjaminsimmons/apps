import type { Booking, DateString, Todo, Trip, TripData } from './types.ts'
import { live } from '../shared/records.ts'
import { addDays, dayLabel } from '../shared/dates.ts'

export interface Day {
  date: DateString
  /** For example `Fri 22 Jan`. */
  label: string
  bookings: Booking[]
}

export function daysBetween(from: DateString, to: DateString): number {
  const fromDate = new Date(Date.UTC(
    parseInt(from.substring(0, 4), 10),
    parseInt(from.substring(5, 7), 10) - 1,
    parseInt(from.substring(8, 10), 10)
  ))
  const toDate = new Date(Date.UTC(
    parseInt(to.substring(0, 4), 10),
    parseInt(to.substring(5, 7), 10) - 1,
    parseInt(to.substring(8, 10), 10)
  ))
  const diffTime = toDate.getTime() - fromDate.getTime()
  return Math.floor(diffTime / (1000 * 60 * 60 * 24))
}

export function liveTrips(data: TripData): Trip[] {
  return live(data.trips).sort((a, b) => {
    if (a.start !== b.start) {
      return a.start < b.start ? -1 : 1
    }
    return a.name < b.name ? -1 : 1
  })
}

export function tripLength(trip: Trip): number {
  return daysBetween(trip.start, trip.end) + 1
}

export function dateRange(trip: Trip): string {
  const startLabel = dayLabel(trip.start)
  const endLabel = dayLabel(trip.end)
  const length = tripLength(trip)
  const daysText = length === 1 ? '1 day' : `${length} days`
  
  if (trip.start === trip.end) {
    return `${startLabel} ${new Date(trip.start).getUTCFullYear()} · ${daysText}`
  }
  
  return `${startLabel} to ${endLabel} ${new Date(trip.start).getUTCFullYear()} · ${daysText}`
}

export function countdown(trip: Trip, today: DateString): string {
  const days = daysBetween(today, trip.start)
  
  if (days > 0) {
    const plural = days === 1 ? 'day' : 'days'
    return `${days} ${plural} to go`
  }
  
  if (days >= -tripLength(trip) + 1) {
    return 'Under way'
  }
  
  return 'Finished'
}

/** The trip's bookings on none of its days, or with a check-out after it ends, in date order. */
export function outsideDates(data: TripData, trip: Trip): Booking[] {
  return live(data.bookings)
    .filter((b) => b.tripId === trip.id && (b.date < trip.start || b.date > trip.end || (b.endDate !== undefined && b.endDate > trip.end)))
    .sort((a, b) => (a.date < b.date ? -1 : 1))
}

export function itinerary(data: TripData, trip: Trip): Day[] {
  const result: Day[] = []
  let currentDate = trip.start
  
  while (currentDate <= trip.end) {
    const label = dayLabel(currentDate)
    const bookings = live(data.bookings)
      .filter(b => b.tripId === trip.id && b.date === currentDate)
      .sort((a, b) => {
        if (a.time === '' && b.time !== '') return -1
        if (b.time === '' && a.time !== '') return 1
        if (a.time !== b.time) return a.time < b.time ? -1 : 1
        return a.title < b.title ? -1 : 1
      })
    
    result.push({
      date: currentDate,
      label,
      bookings
    })
    
    currentDate = addDays(currentDate, 1)
  }
  
  return result
}

export function stillToBook(data: TripData, tripId: string): Booking[] {
  return live(data.bookings)
    .filter(b => b.tripId === tripId && !b.booked)
    .sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1
      if (a.time === '' && b.time !== '') return -1
      if (b.time === '' && a.time !== '') return 1
      return a.time < b.time ? -1 : 1
    })
}

/** A trip's to-dos, without its packing list. */
export function tripTodos(data: TripData, tripId: string): Todo[] {
  const todos = live(data.todos).filter(t => t.tripId === tripId && t.packing !== true)
  
  // Separate done and not-done todos
  const notDone = todos.filter(t => !t.done)
  const done = todos.filter(t => t.done)
  
  // Return not-done todos first, then done todos in their original order
  return [...notDone, ...done]
}
