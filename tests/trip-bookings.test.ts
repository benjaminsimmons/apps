import type { Booking } from '../src/trip/types.ts'
import { describe, expect, it } from 'vitest'
import {
  BOOKING_DATE, BOOKING_OUTSIDE, BOOKING_TIME, BOOKING_TITLE_BLANK, NO_BOOKING,
  addBooking, blankBooking, deleteBooking, updateBooking,
} from '../src/trip/bookings.ts'
import { NO_TRIP, deleteTrip } from '../src/trip/trips.ts'
import { TripError } from '../src/trip/types.ts'
import { NOW, sampleData } from './trip-fixtures.ts'

const fails = (f: () => unknown, message: string) => {
  try { f() } catch (e) {
    expect(e instanceof TripError).toBe(true)
    expect((e as Error).message).toBe(message)
    return
  }
  throw new Error('expected a TripError: ' + message)
}
const input = (over: Partial<ReturnType<typeof blankBooking>> = {}) => ({ ...blankBooking('2027-01-23'), title: 'Museum', ...over })

describe('bookings', () => {
  it('blank', () => {
    expect(blankBooking('2027-01-22')).toEqual({ type: 'flight', title: '', date: '2027-01-22', time: '', place: '', ref: '', notes: '', booked: true })
  })
  it('check', () => {
    const d = sampleData()
    fails(() => addBooking(d, 'gone', input(), NOW, 'n'), NO_TRIP)
    fails(() => addBooking(deleteTrip(d, 'lis', NOW), 'lis', input(), NOW, 'n'), NO_TRIP)
    fails(() => addBooking(d, 'lis', input({ title: '  ' }), NOW, 'n'), BOOKING_TITLE_BLANK)
    fails(() => addBooking(d, 'lis', input({ date: '23/01/2027' }), NOW, 'n'), BOOKING_DATE)
    fails(() => addBooking(d, 'lis', input({ date: '2027-01-26' }), NOW, 'n'), BOOKING_OUTSIDE)
    fails(() => addBooking(d, 'lis', input({ date: '2027-01-21' }), NOW, 'n'), BOOKING_OUTSIDE)
    fails(() => addBooking(d, 'lis', input({ time: '7:40' }), NOW, 'n'), BOOKING_TIME)
    fails(() => addBooking(d, 'lis', input({ time: '24:00' }), NOW, 'n'), BOOKING_TIME)
    expect(addBooking(d, 'lis', input({ date: '2027-01-25', time: '23:59' }), NOW, 'n').bookings).toHaveLength(5)
    expect(addBooking(d, 'lis', input({ date: '2027-01-22', time: '' }), NOW, 'n').bookings).toHaveLength(5)
    fails(() => updateBooking(d, 'b1', input({ title: '' }), NOW), BOOKING_TITLE_BLANK)
  })
  it('tidy', () => {
    const r = addBooking(sampleData(), 'lis', input({ title: ' Museum ', place: ' Belém ', ref: ' X1 ', notes: ' bring ID ', time: ' 10:30 ' }), NOW, 'n')
    expect(r.bookings.at(-1)).toMatchObject({ title: 'Museum', place: 'Belém', ref: 'X1', notes: 'bring ID', time: '10:30' })
  })
  it('add', () => {
    const d = sampleData()
    const r = addBooking(d, 'lis', input({ booked: false }), NOW, 'n')
    expect(r.bookings.at(-1)).toEqual({ id: 'n', tripId: 'lis', type: 'flight', title: 'Museum', date: '2027-01-23', time: '', place: '', ref: '', notes: '', booked: false, updatedAt: NOW.toISOString() })
    expect(d.bookings).toHaveLength(4)
  })
  it('update', () => {
    const r = updateBooking(sampleData(), 'b1', input({ type: 'train', title: 'Train to Sintra', time: '09:15' }), NOW)
    expect(r.bookings.find((b: Booking) => b.id === 'b1')).toMatchObject({ id: 'b1', tripId: 'lis', type: 'train', title: 'Train to Sintra', date: '2027-01-23', time: '09:15', updatedAt: NOW.toISOString() })
    fails(() => updateBooking(sampleData(), 'nope', input(), NOW), NO_BOOKING)
    fails(() => updateBooking(deleteBooking(sampleData(), 'b1', NOW), 'b1', input(), NOW), NO_BOOKING)
  })
  it('delete', () => {
    expect(deleteBooking(sampleData(), 'b2', NOW).bookings.find((b: Booking) => b.id === 'b2')).toMatchObject({ deleted: true, updatedAt: NOW.toISOString() })
  })
  it('by-id', () => {
    const d = deleteBooking(sampleData(), 'b1', NOW)
    const r = updateBooking(d, 'b3', input({ title: 'Z2' }), NOW)
    expect(r.bookings.find((b: Booking) => b.id === 'b3')?.title).toBe('Z2')
    expect(r.bookings.find((b: Booking) => b.id === 'b2')?.title).toBe('Casa Alfama')
    const gone = deleteBooking(d, 'b3', NOW)
    expect(gone.bookings.find((b: Booking) => b.id === 'b3')?.deleted).toBe(true)
    expect(gone.bookings.find((b: Booking) => b.id === 'b2')?.deleted).toBeUndefined()
  })
})
