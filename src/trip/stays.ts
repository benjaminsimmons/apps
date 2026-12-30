import { live } from '../shared/records.ts'
import type { Booking, DateString, TripData } from './types.ts'

/** A stay that began on an earlier day, as it shows on a later one. */
export interface StayOnDay {
  booking: Booking
  /** True on the day of check-out, false on the days between. */
  leaving: boolean
}

/** The stays with a check-out date that cover the day, after their check-in day: the one ending that day comes first. */
export function staysOn(data: TripData, tripId: string, date: DateString): StayOnDay[] {
  return live(data.bookings)
    .filter((b) => b.tripId === tripId && b.type === 'stay' && b.endDate !== undefined && b.date < date && date <= b.endDate)
    .map((booking) => ({ booking, leaving: booking.endDate === date }))
    .sort((a, b) => Number(b.leaving) - Number(a.leaving) || (a.booking.title < b.booking.title ? -1 : 1))
}

/** The same text for days covered by the same stays in the same way, so they can share one line. */
export function sameStays(stays: StayOnDay[]): string {
  return stays.map((s) => s.booking.id + (s.leaving ? ' out' : '')).join(',')
}
