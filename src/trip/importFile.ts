import { TripError } from './types.ts'
import type { TripData } from './types.ts'
import { addTrip } from './trips.ts'
import { addBooking, BookingInput } from './bookings.ts'
import { liveTrips } from './views.ts'

export const BAD_IMPORT = 'This is not a trip to import. Check it follows the import format below.'

export const IMPORT_EXAMPLE: string = JSON.stringify({
  trip: { name: 'Lisbon', start: '2027-01-22', end: '2027-01-25' },
  bookings: [{ type: 'flight', title: 'Flight to Lisbon', date: '2027-01-22', time: '07:40', place: 'Heathrow Terminal 5', ref: 'ABC123', notes: '', booked: true }]
}, null, 2)

export interface ImportResult {
  data: TripData
  tripId: string
  count: number
}

export function importTrip(data: TripData, text: string, now: Date, makeId: () => string): ImportResult {
  let parsed: { trip: { name: string; start: string; end: string }; bookings: object[] }
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new TripError(BAD_IMPORT)
  }
  
  if (!parsed || typeof parsed !== 'object' || !parsed.trip || typeof parsed.trip !== 'object' ||
      !parsed.bookings || !Array.isArray(parsed.bookings)) {
    throw new TripError(BAD_IMPORT)
  }
  
  const { trip, bookings } = parsed
  
  if (typeof trip.name !== 'string' || typeof trip.start !== 'string' || typeof trip.end !== 'string') {
    throw new TripError(BAD_IMPORT)
  }
  
  // Find existing trip with same name and dates
  const trimmedName = trip.name.trim()
  const existingTrip = liveTrips(data).find(t => 
    t.name.toLowerCase() === trimmedName.toLowerCase() && 
    t.start === trip.start && 
    t.end === trip.end
  )
  
  let tripId: string
  if (existingTrip) {
    tripId = existingTrip.id
  } else {
    // Add new trip
    const newData = addTrip(data, trip.name, trip.start, trip.end, now, makeId())
    tripId = newData.trips[newData.trips.length - 1].id
    data = newData
  }
  
  // Process bookings
  let count = 0
  
  // First, validate all bookings to ensure they're valid before any are added
  const bookingInputs: BookingInput[] = []
  for (let i = 0; i < bookings.length; i++) {
    const booking = bookings[i]
    if (typeof booking !== 'object') {
      throw new TripError(BAD_IMPORT)
    }
    
    const bookingObj = booking as Record<string, unknown>
    
    let type = bookingObj.type
    if (!type || typeof type !== 'string' || !['flight', 'stay', 'train', 'car', 'activity', 'other'].includes(type)) {
      type = 'other'
    }
    
    const input: BookingInput = {
      type: type as 'flight' | 'stay' | 'train' | 'car' | 'activity' | 'other',
      title: typeof bookingObj.title === 'string' ? bookingObj.title : '',
      date: typeof bookingObj.date === 'string' ? bookingObj.date : '',
      time: typeof bookingObj.time === 'string' ? bookingObj.time : '',
      place: typeof bookingObj.place === 'string' ? bookingObj.place : '',
      ref: typeof bookingObj.ref === 'string' ? bookingObj.ref : '',
      notes: typeof bookingObj.notes === 'string' ? bookingObj.notes : '',
      booked: typeof bookingObj.booked === 'boolean' ? bookingObj.booked : true
    }
    
    bookingInputs.push(input)
  }
  
  // Now add all bookings, throwing if any fail
  const newData = { ...data }
  for (let i = 0; i < bookingInputs.length; i++) {
    const input = bookingInputs[i]
    try {
      const result = addBooking(newData, tripId, input, now, makeId())
      Object.assign(newData, result)
      count++
    } catch (e) {
      if (e instanceof TripError) {
        throw new TripError(`Booking ${i + 1}: ${e.message}`)
      }
      throw e
    }
  }
  
  return { data: newData, tripId, count }
}
