import type { Booking, Todo, Trip } from '../src/trip/types.ts'
import { describe, expect, it } from 'vitest'
import { countdown, dateRange, dayLabel, daysBetween, itinerary, liveTrips, stillToBook, tripLength, tripTodos } from '../src/trip/views.ts'
import { sampleBooking, sampleData, sampleTodo, sampleTrip } from './trip-fixtures.ts'

describe('trip views', () => {
  it('days-between', () => {
    expect(daysBetween('2027-01-10', '2027-01-22')).toBe(12)
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
    expect(daysBetween('2027-01-22', '2027-01-10')).toBe(-12)
  })
  it('day-label', () => {
    expect(dayLabel('2027-01-22')).toBe('Fri 22 Jan')
    expect(dayLabel('2027-01-03')).toBe('Sun 3 Jan')
    expect(dayLabel('2027-12-04')).toBe('Sat 4 Dec')
  })
  it('live-trips', () => {
    const d = sampleData()
    d.trips.push(sampleTrip('early', { name: 'Bath', start: '2027-01-02', end: '2027-01-03' }))
    d.trips.push(sampleTrip('gone', { name: 'Gone', start: '2026-12-01', end: '2026-12-02', deleted: true }))
    d.trips.push(sampleTrip('same', { name: 'Albufeira', start: '2027-01-22', end: '2027-01-23' }))
    expect(liveTrips(d).map((t: Trip) => t.id)).toEqual(['early', 'same', 'lis', 'snow'])
  })
  it('length', () => {
    expect(tripLength(sampleTrip('a'))).toBe(4)
    expect(tripLength(sampleTrip('a', { end: '2027-01-22' }))).toBe(1)
  })
  it('range', () => {
    expect(dateRange(sampleTrip('a'))).toBe('Fri 22 Jan to Mon 25 Jan 2027 · 4 days')
    expect(dateRange(sampleTrip('a', { end: '2027-01-22' }))).toBe('Fri 22 Jan 2027 · 1 day')
  })
  it('countdown', () => {
    const t = sampleTrip('a')
    expect(countdown(t, '2027-01-10')).toBe('12 days to go')
    expect(countdown(t, '2027-01-21')).toBe('1 day to go')
    expect(countdown(t, '2027-01-22')).toBe('Under way')
    expect(countdown(t, '2027-01-25')).toBe('Under way')
    expect(countdown(t, '2027-01-26')).toBe('Finished')
  })
  it('itinerary', () => {
    const d = sampleData()
    d.bookings.push(sampleBooking('b5', 'lis', { title: 'Breakfast', time: '' }))
    d.bookings.push(sampleBooking('b6', 'lis', { title: 'Late', time: '22:00', deleted: true }))
    d.bookings.push(sampleBooking('b7', 'snow', { title: 'Other trip' }))
    const days = itinerary(d, d.trips[0])
    expect(days.map((x: { date: string }) => x.date)).toEqual(['2027-01-22', '2027-01-23', '2027-01-24', '2027-01-25'])
    expect(days[0].label).toBe('Fri 22 Jan')
    expect(days[0].bookings.map((b: Booking) => b.id)).toEqual(['b5', 'b1', 'b2'])
    expect(days[1].bookings.map((b: Booking) => b.id)).toEqual(['b3'])
    expect(days[3].bookings).toEqual([])
  })
  it('still-to-book', () => {
    const d = sampleData()
    d.bookings.push(sampleBooking('b8', 'lis', { title: 'Airport transfer', date: '2027-01-22', time: '06:00', booked: false }))
    d.bookings.push(sampleBooking('b9', 'lis', { title: 'Gone', booked: false, deleted: true }))
    expect(stillToBook(d, 'lis').map((b: Booking) => b.id)).toEqual(['b8', 'b4'])
  })
  it('todos', () => {
    const d = sampleData()
    d.todos.push(sampleTodo('t3', 'lis', { title: 'Pack' }))
    d.todos.push(sampleTodo('t4', 'lis', { title: 'Gone', deleted: true }))
    d.todos.push(sampleTodo('t5', 'snow'))
    expect(tripTodos(d, 'lis').map((t: Todo) => t.id)).toEqual(['t1', 't3', 't2'])
  })
})
