import { TripError } from './types.ts'
import type { TripData, BookingType } from './types.ts'
import { addTrip } from './trips.ts'
import { addBooking } from './bookings.ts'
import { liveTrips } from './views.ts'

export const BAD_IMPORT = 'This is not a trip to import. Check it follows the import format below.'

export const IMPORT_EXAMPLE: string = JSON.stringify({
  trip: { name: 'Lisbon', start: '2027-01-22', end: '2027-01-25' },
  bookings: [{ type: 'flight', title: 'Flight to Lisbon', date: '2027-01-22', time: '07:40', place: 'Heathrow Terminal 5', ref: 'ABC123', notes: '', booked: true },
    { type: 'stay', title: 'Casa Alfama', date: '2027-01-22', endDate: '2027-01-25', time: '15:00', place: 'Alfama', ref: 'HT4821', notes: '', booked: true, cost: 540 }]
}, null, 2)

export interface ImportResult {
  data: TripData
  tripId: string
  count: number
}

export function importTrip(data: TripData, text: string, now: Date, makeId: () => string): ImportResult {
  let parsed: { trip: { name: string; start: string; end: string }; bookings: Array<{ [key: string]: unknown }> }
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new TripError(BAD_IMPORT)
  }

  if (!parsed || typeof parsed !== 'object' || parsed === null) {
    throw new TripError(BAD_IMPORT)
  }

  const { trip, bookings } = parsed

  if (!trip || typeof trip !== 'object' || trip === null) {
    throw new TripError(BAD_IMPORT)
  }

  const { name, start, end } = trip
  if (typeof name !== 'string' || typeof start !== 'string' || typeof end !== 'string') {
    throw new TripError(BAD_IMPORT)
  }

  if (!Array.isArray(bookings)) {
    throw new TripError(BAD_IMPORT)
  }

  for (const b of bookings) {
    if (typeof b !== 'object' || b === null || Array.isArray(b)) {
      throw new TripError(BAD_IMPORT)
    }
  }

  const trips = liveTrips(data)
  const existingTrip = trips.find(t => 
    t.name.trim().toLowerCase() === name.trim().toLowerCase() &&
    t.start === start &&
    t.end === end
  )

  let newData = data
  let tripId: string

  if (existingTrip) {
    tripId = existingTrip.id
  } else {
    const result = addTrip(data, name, start, end, now, makeId())
    newData = result
    tripId = newData.trips[newData.trips.length - 1].id
  }

  let count = 0

  for (let i = 0; i < bookings.length; i++) {
    const b = bookings[i]
    
    // Determine booking type
    let type: BookingType = 'other'
    if (b.type && typeof b.type === 'string' && ['flight', 'stay', 'train', 'car', 'activity', 'other'].includes(b.type)) {
      type = b.type as BookingType
    }

    const input = {
      type,
      title: typeof b.title === 'string' ? b.title : '',
      date: typeof b.date === 'string' ? b.date : '',
      endDate: typeof b.endDate === 'string' ? b.endDate : undefined,
      time: typeof b.time === 'string' ? b.time : '',
      place: typeof b.place === 'string' ? b.place : '',
      ref: typeof b.ref === 'string' ? b.ref : '',
      notes: typeof b.notes === 'string' ? b.notes : '',
      booked: typeof b.booked === 'boolean' ? b.booked : true,
      cost: typeof b.cost === 'number' ? b.cost : undefined
    }

    // Check if this booking already exists in the trip
    const isDuplicate = newData.bookings.some(booking => 
      booking.tripId === tripId &&
      booking.type === input.type &&
      booking.title.trim().toLowerCase() === input.title.trim().toLowerCase() &&
      booking.date === input.date &&
      booking.time === input.time
    )

    if (isDuplicate) {
      continue
    }

    try {
      const result = addBooking(newData, tripId, input, now, makeId())
      newData = result
      count++
    } catch (e) {
      throw new TripError(`Booking ${i + 1}: ${(e as Error).message}`)
    }
  }

  return {
    data: newData,
    tripId,
    count
  }
}
