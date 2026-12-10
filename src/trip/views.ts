import type { Booking, DateString, Todo, Trip, TripData } from './types.ts'
import { live } from '../shared/records.ts'
import { addDays, isValidDate } from '../planner/dates.ts'

export interface Day {
  date: DateString
  /** For example `Fri 22 Jan`. */
  label: string
  bookings: Booking[]
}

export function daysBetween(from: DateString, to: DateString): number {
  if (!isValidDate(from) || !isValidDate(to)) {
    throw new Error('Invalid date format')
  }
  
  const fromUTC = Date.UTC(
    parseInt(from.substring(0, 4), 10),
    parseInt(from.substring(5, 7), 10) - 1,
    parseInt(from.substring(8, 10), 10)
  )
  
  const toUTC = Date.UTC(
    parseInt(to.substring(0, 4), 10),
    parseInt(to.substring(5, 7), 10) - 1,
    parseInt(to.substring(8, 10), 10)
  )
  
  const diffTime = toUTC - fromUTC
  return Math.floor(diffTime / (1000 * 60 * 60 * 24))
}

export function dayLabel(date: DateString): string {
  if (!isValidDate(date)) {
    throw new Error('Invalid date format')
  }
  
  const [year, month, day] = date.split('-').map(Number)
  const dateObj = new Date(Date.UTC(year, month - 1, day))
  
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  
  const weekday = weekdays[dateObj.getUTCDay()]
  const monthName = months[dateObj.getUTCMonth()]
  
  // Remove leading zero from day
  const dayWithoutZero = day.toString().replace(/^0+/, '')
  
  return `${weekday} ${dayWithoutZero} ${monthName}`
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
  
  if (length === 1) {
    return `${startLabel} ${trip.start.substring(0, 4)} · 1 day`
  }
  
  return `${startLabel} to ${endLabel} ${trip.start.substring(0, 4)} · ${length} days`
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

export function itinerary(data: TripData, trip: Trip): Day[] {
  const result: Day[] = []
  let currentDate = trip.start
  
  while (currentDate <= trip.end) {
    const bookings = live(data.bookings)
      .filter(b => b.tripId === trip.id && b.date === currentDate)
      .sort((a, b) => {
        // Bookings with no time come first
        if (a.time === '' && b.time !== '') return -1
        if (b.time === '' && a.time !== '') return 1
        // Then sort by time
        if (a.time !== b.time) return a.time < b.time ? -1 : 1
        // Finally by title
        return a.title < b.title ? -1 : 1
      })
    
    result.push({
      date: currentDate,
      label: dayLabel(currentDate),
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
      if (a.date !== b.date) {
        return a.date < b.date ? -1 : 1
      }
      if (a.time !== b.time) {
        return a.time < b.time ? -1 : 1
      }
      return 0
    })
}

export function tripTodos(data: TripData, tripId: string): Todo[] {
  const todos = live(data.todos).filter(t => t.tripId === tripId)
  
  // Separate done and not-done todos
  const notDone = todos.filter(t => !t.done)
  const done = todos.filter(t => t.done)
  
  // Return not-done todos first, then done todos in their original order
  return [...notDone, ...done]
}
