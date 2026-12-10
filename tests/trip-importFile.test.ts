import { describe, expect, it } from 'vitest'
import { BAD_IMPORT, IMPORT_EXAMPLE, importTrip } from '../src/trip/importFile.ts'
import { BOOKING_TIME } from '../src/trip/bookings.ts'
import { END_BEFORE_START } from '../src/trip/trips.ts'
import { TripError, emptyTrips } from '../src/trip/types.ts'
import { NOW, sampleData } from './trip-fixtures.ts'

const ids = () => { let n = 0; return () => 'id' + String(++n) }
const fails = (f: () => unknown, message: string) => {
  try { f() } catch (e) {
    expect(e instanceof TripError).toBe(true)
    expect((e as Error).message).toBe(message)
    return
  }
  throw new Error('expected a TripError: ' + message)
}
const file = (over: object = {}) => JSON.stringify({
  trip: { name: 'Porto', start: '2027-05-01', end: '2027-05-03' },
  bookings: [
    { type: 'train', title: 'Train to Porto', date: '2027-05-01', time: '08:00', ref: 'T9' },
    { type: 'boat', title: 'River cruise', date: '2027-05-02', booked: false },
  ],
  ...over,
})

describe('import file', () => {
  it('example', () => {
    const parsed = JSON.parse(IMPORT_EXAMPLE)
    expect(parsed.trip).toEqual({ name: 'Lisbon', start: '2027-01-22', end: '2027-01-25' })
    expect(parsed.bookings[0]).toMatchObject({ type: 'flight', title: 'Flight to Lisbon', time: '07:40', booked: true })
    expect(IMPORT_EXAMPLE).toContain('\n  "trip"')
  })
  it('shape', () => {
    fails(() => importTrip(emptyTrips(), 'nope', NOW, ids()), BAD_IMPORT)
    fails(() => importTrip(emptyTrips(), JSON.stringify({ bookings: [] }), NOW, ids()), BAD_IMPORT)
    fails(() => importTrip(emptyTrips(), file({ bookings: {} }), NOW, ids()), BAD_IMPORT)
    fails(() => importTrip(emptyTrips(), file({ trip: { name: 'X', start: 5, end: '2027-05-03' } }), NOW, ids()), BAD_IMPORT)
  })
  it('trip', () => {
    const r = importTrip(emptyTrips(), file(), NOW, ids())
    expect(r.data.trips).toHaveLength(1)
    expect(r.data.trips[0]).toMatchObject({ id: 'id1', name: 'Porto', start: '2027-05-01', end: '2027-05-03' })
    const again = importTrip(sampleData(), file({ trip: { name: ' lisbon ', start: '2027-01-22', end: '2027-01-25' }, bookings: [{ title: 'Fado night', date: '2027-01-24', time: '21:00' }] }), NOW, ids())
    expect(again.tripId).toBe('lis')
    expect(again.data.trips).toHaveLength(2)
    fails(() => importTrip(emptyTrips(), file({ trip: { name: 'X', start: '2027-05-03', end: '2027-05-01' } }), NOW, ids()), END_BEFORE_START)
  })
  it('bookings', () => {
    const r = importTrip(emptyTrips(), file(), NOW, ids())
    expect(r.data.bookings).toHaveLength(2)
    expect(r.data.bookings[0]).toMatchObject({ id: 'id2', tripId: 'id1', type: 'train', title: 'Train to Porto', time: '08:00', ref: 'T9', place: '', notes: '', booked: true })
    expect(r.data.bookings[1]).toMatchObject({ type: 'other', title: 'River cruise', time: '', booked: false })
  })
  it('all-or-nothing', () => {
    const d = emptyTrips()
    fails(() => importTrip(d, file({ bookings: [{ title: 'Ok', date: '2027-05-01' }, { title: 'Bad', date: '2027-05-02', time: '8am' }] }), NOW, ids()), 'Booking 2: ' + BOOKING_TIME)
    expect(d).toEqual(emptyTrips())
  })
  it('result', () => {
    const r = importTrip(emptyTrips(), file(), NOW, ids())
    expect(r.tripId).toBe('id1')
    expect(r.count).toBe(2)
  })
  it('shape-null', () => {
    fails(() => importTrip(emptyTrips(), file({ bookings: [null] }), NOW, ids()), BAD_IMPORT)
    fails(() => importTrip(emptyTrips(), file({ bookings: [{ title: 'Fine', date: '2027-05-01' }, 'nope'] }), NOW, ids()), BAD_IMPORT)
  })
  it('no-repeats', () => {
    const first = importTrip(emptyTrips(), file(), NOW, ids())
    expect(first.count).toBe(2)
    const again = importTrip(first.data, file(), NOW, ids())
    expect(again.tripId).toBe(first.tripId)
    expect(again.count).toBe(0)
    expect(again.data.bookings).toHaveLength(2)
    const more = importTrip(first.data, file({ bookings: [{ type: 'train', title: ' Train to Porto ', date: '2027-05-01', time: '08:00' }, { title: 'Port tasting', date: '2027-05-03' }] }), NOW, ids())
    expect(more.count).toBe(1)
    expect(more.data.bookings.map((b) => b.title)).toEqual(['Train to Porto', 'River cruise', 'Port tasting'])
  })
})
