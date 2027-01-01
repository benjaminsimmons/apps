import { TripError } from './types.ts'
import type { BookingType, DateString, TripData } from './types.ts'
import { COST_BAD, isAmount } from './costs.ts'
import { NO_TRIP } from './trips.ts'
import { isValidDate } from '../shared/dates.ts'
import { touch } from '../shared/records.ts'

/** What the booking form gives. */
export interface BookingInput {
  type: BookingType
  title: string
  date: DateString
  /** The check-out date, for a stay that has one. */
  endDate?: DateString
  time: string
  place: string
  ref: string
  notes: string
  booked: boolean
  /** In dollars; left out when not given. */
  cost?: number
}

export const BOOKING_TITLE_BLANK = 'Give the booking a title.'
export const BOOKING_DATE = 'Enter the date of the booking.'
export const BOOKING_OUTSIDE = 'Pick a date between the first and last day of the trip.'
export const CHECK_OUT = 'Pick a check-out date after the check-in date, and no later than the last day of the trip.'
export const BOOKING_TIME = 'Enter the time as hours and minutes, for example 07:40.'
export const NO_BOOKING = 'That booking no longer exists.'

export function blankBooking(date: DateString): BookingInput {
  return {
    type: 'flight',
    title: '',
    date,
    time: '',
    place: '',
    ref: '',
    notes: '',
    booked: true
  }
}

/** The form's text without spaces at its ends, a check-out date only on a stay that has one, and a cost only when given. */
function tidy({ endDate, cost, ...input }: BookingInput): BookingInput {
  return {
    ...input,
    title: input.title.trim(),
    place: input.place.trim(),
    ref: input.ref.trim(),
    notes: input.notes.trim(),
    time: input.time.trim(),
    ...(input.type === 'stay' && endDate ? { endDate } : {}),
    ...(cost === undefined ? {} : { cost }),
  }
}

function checkBooking(data: TripData, tripId: string, input: BookingInput): void {
  const trip = data.trips.find(t => t.id === tripId && !t.deleted)
  if (!trip) throw new TripError(NO_TRIP)
  
  const trimmed = tidy(input)
  
  if (!trimmed.title) throw new TripError(BOOKING_TITLE_BLANK)
  if (!isValidDate(trimmed.date)) throw new TripError(BOOKING_DATE)
  
  const { start, end } = trip
  if (trimmed.date < start || trimmed.date > end) throw new TripError(BOOKING_OUTSIDE)
  if (trimmed.endDate !== undefined && (!isValidDate(trimmed.endDate) || trimmed.endDate <= trimmed.date || trimmed.endDate > end)) {
    throw new TripError(CHECK_OUT)
  }
  
  if (trimmed.cost !== undefined && !isAmount(trimmed.cost)) throw new TripError(COST_BAD)
  
  if (trimmed.time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(trimmed.time)) {
    throw new TripError(BOOKING_TIME)
  }
}

export function addBooking(data: TripData, tripId: string, input: BookingInput, now: Date, id: string): TripData {
  checkBooking(data, tripId, input)
  
  const trimmed = tidy(input)
  
  const booking = {
    id,
    tripId,
    ...trimmed,
    updatedAt: now.toISOString()
  }
  
  return {
    ...data,
    bookings: [...data.bookings, booking]
  }
}

export function updateBooking(data: TripData, id: string, input: BookingInput, now: Date): TripData {
  const bookingIndex = data.bookings.findIndex(b => b.id === id)
  if (bookingIndex === -1) throw new TripError(NO_BOOKING)
  
  const booking = data.bookings[bookingIndex]
  if (booking.deleted) throw new TripError(NO_BOOKING)
  
  checkBooking(data, booking.tripId, input)
  
  const trimmed = tidy(input)
  
  const rest = { ...booking }
  // So a check-out date or cost taken off in the form goes.
  delete rest.endDate
  delete rest.cost
  const updatedBooking = {
    ...rest,
    ...trimmed,
    updatedAt: now.toISOString()
  }
  
  const bookings = [...data.bookings]
  bookings[bookingIndex] = updatedBooking
  
  return {
    ...data,
    bookings
  }
}

export function deleteBooking(data: TripData, id: string, now: Date): TripData {
  const bookingIndex = data.bookings.findIndex(b => b.id === id)
  if (bookingIndex === -1) throw new TripError(NO_BOOKING)
  
  const booking = data.bookings[bookingIndex]
  if (booking.deleted) throw new TripError(NO_BOOKING)
  
  const updatedBooking = touch({ ...booking, deleted: true }, now)
  
  const bookings = [...data.bookings]
  bookings[bookingIndex] = updatedBooking
  
  return {
    ...data,
    bookings
  }
}
