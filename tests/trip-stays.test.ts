import { describe, expect, it } from 'vitest'
import { CHECK_OUT, addBooking, blankBooking, updateBooking } from '../src/trip/bookings.ts'
import { dayRuns } from '../src/trip/dayRuns.ts'
import { parseBookingReply } from '../src/trip/emailRead.ts'
import { importTrip } from '../src/trip/importFile.ts'
import { staysOn } from '../src/trip/stays.ts'
import { exportJson, parseJson } from '../src/trip/transfer.ts'
import { emptyTrips } from '../src/trip/types.ts'
import { itinerary } from '../src/trip/views.ts'
import { NOW, sampleBooking, sampleTrip } from './trip-fixtures.ts'

const trip = sampleTrip('lis')   // 22 to 25 January
const hotel = sampleBooking('h', 'lis', { type: 'stay', title: 'Casa Alfama', endDate: '2027-01-25' })
const data = { ...emptyTrips(), trips: [trip], bookings: [hotel] }
const input = { ...blankBooking('2027-01-22'), type: 'stay' as const, title: 'Hotel' }

describe('a stay with a check-out date', () => {
  it('shows on each day after check-in, and as leaving on the last', () => {
    const on = (date: string) => staysOn(data, 'lis', date).map((s) => [s.booking.id, s.leaving])
    expect(on('2027-01-22')).toEqual([])
    expect(on('2027-01-23')).toEqual([['h', false]])
    expect(on('2027-01-25')).toEqual([['h', true]])
    expect(on('2027-01-26')).toEqual([])
    expect(staysOn(data, 'other', '2027-01-23')).toEqual([])
  })
  it('leaves out deleted stays, stays with no check-out, and other types; the one ending comes first', () => {
    const d = { ...data, bookings: [
      { ...hotel, id: 'gone', deleted: true }, { ...hotel, id: 'open', endDate: undefined }, { ...hotel, id: 'car', type: 'car' as const },
      { ...hotel, id: 'a', title: 'A' }, { ...hotel, id: 'z', title: 'Z', endDate: '2027-01-24' },
    ] }
    expect(staysOn(d, 'lis', '2027-01-24').map((s) => s.booking.id)).toEqual(['z', 'a'])
  })
  it('joins empty days only when the same stays cover them', () => {
    const runs = dayRuns(itinerary(data, trip), (date) => staysOn(data, 'lis', date))
    expect(runs.map((r) => [r.label, r.stays.map((s) => s.leaving)])).toEqual([['Fri 22 Jan', []], ['Sat 23 Jan to Sun 24 Jan', [false]], ['Mon 25 Jan', [true]]])
  })
  it('names a joined run from its own first day', () => {
    const later = { ...data, bookings: [{ ...hotel, date: '2027-01-21', endDate: '2027-01-23' }] }
    const runs = dayRuns(itinerary(later, trip), (date) => staysOn(later, 'lis', date))
    expect(runs.map((r) => r.label)).toEqual(['Fri 22 Jan', 'Sat 23 Jan', 'Sun 24 Jan to Mon 25 Jan'])
  })
  it('is refused on or before check-in, and after the trip', () => {
    for (const endDate of ['2027-01-22', '2027-01-21', '2027-01-26', 'soon']) {
      expect(() => addBooking(data, 'lis', { ...input, endDate }, NOW, 'n')).toThrow(CHECK_OUT)
    }
    expect(addBooking(data, 'lis', { ...input, endDate: '2027-01-23' }, NOW, 'n').bookings.at(-1)?.endDate).toBe('2027-01-23')
  })
  it('goes when it is cleared, or the type is no longer a stay', () => {
    expect(updateBooking(data, 'h', { ...input, endDate: '' }, NOW).bookings[0]).not.toHaveProperty('endDate')
    expect(updateBooking(data, 'h', { ...input, type: 'car', endDate: '2027-01-25' }, NOW).bookings[0]).not.toHaveProperty('endDate')
    expect(addBooking(data, 'lis', input, NOW, 'n').bookings.at(-1)).not.toHaveProperty('endDate')
  })
  it('is kept by a backup, read from an email and brought in by an import', () => {
    expect(parseJson(exportJson(data)).bookings[0].endDate).toBe('2027-01-25')
    expect(() => parseJson(exportJson({ ...data, bookings: [{ ...hotel, endDate: 5 as unknown as string }] }))).toThrow()
    expect(parseBookingReply('{"type":"stay","endDate":"2027-01-25"}')).toEqual({ type: 'stay', endDate: '2027-01-25' })
    expect(parseBookingReply('{"type":"stay","endDate":"Monday"}')).toEqual({ type: 'stay' })
    const file = { trip: { name: 'Rome', start: '2027-01-22', end: '2027-01-25' }, bookings: [{ type: 'stay', title: 'Hotel', date: '2027-01-22', endDate: '2027-01-24' }] }
    expect(importTrip(emptyTrips(), JSON.stringify(file), NOW, () => 'x').data.bookings[0].endDate).toBe('2027-01-24')
  })
})
