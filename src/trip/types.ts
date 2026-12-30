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
  /** What the trip may cost, in dollars. Missing when none was set. */
  budget?: number
}

export interface Booking extends Rec {
  tripId: string
  type: BookingType
  title: string
  /** The day it is on; for a stay, the check-in day. */
  date: DateString
  /** The check-out day of a stay. Missing when none was given, on other types, and in files saved before stays had one. */
  endDate?: DateString
  /** `HH:MM` in 24-hour time, or `''` when the booking has no time. */
  time: string
  place: string
  ref: string
  notes: string
  /** False while it is still to book. */
  booked: boolean
  /** What it costs, in dollars. Missing when not given. */
  cost?: number
}

export interface Todo extends Rec {
  tripId: string
  title: string
  done: boolean
  /** True for a thing on the trip's packing list. Missing on a to-do. */
  packing?: boolean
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

export function emptyTrips(): TripData {
  return { version: 1, trips: [], bookings: [], todos: [] }
}
