import type { Booking, Todo, Trip } from '../src/trip/types.ts'
import { describe, expect, it } from 'vitest'
import {
  END_BEFORE_START, NO_TRIP, TODO_BLANK, TRIP_DATES, TRIP_NAME_BLANK, TRIP_NAME_LONG, TRIP_TOO_LONG,
  addTodo, addTrip, deleteTodo, deleteTrip, toggleTodo, updateTrip,
} from '../src/trip/trips.ts'
import { TripError, emptyTrips } from '../src/trip/types.ts'
import { NOW, sampleData } from './trip-fixtures.ts'

const fails = (f: () => unknown, message: string) => {
  try { f() } catch (e) {
    expect(e instanceof TripError).toBe(true)
    expect((e as Error).message).toBe(message)
    return
  }
  throw new Error('expected a TripError: ' + message)
}

describe('trips', () => {
  it('check-trip', () => {
    const d = emptyTrips()
    fails(() => addTrip(d, '   ', '2027-01-22', '2027-01-25', NOW, 'x'), TRIP_NAME_BLANK)
    fails(() => addTrip(d, 'a'.repeat(101), '2027-01-22', '2027-01-25', NOW, 'x'), TRIP_NAME_LONG)
    fails(() => addTrip(d, 'Lisbon', '', '2027-01-25', NOW, 'x'), TRIP_DATES)
    fails(() => addTrip(d, 'Lisbon', '2027-02-30', '2027-03-02', NOW, 'x'), TRIP_DATES)
    fails(() => addTrip(d, 'Lisbon', '2027-01-25', '2027-01-22', NOW, 'x'), END_BEFORE_START)
    fails(() => addTrip(d, 'Lisbon', '2027-01-01', '2027-03-02', NOW, 'x'), TRIP_TOO_LONG)
    expect(addTrip(d, 'Long trip', '2027-01-01', '2027-03-01', NOW, 'x').trips).toHaveLength(1)
    fails(() => updateTrip(sampleData(), 'lis', '', '2027-01-22', '2027-01-25', NOW), TRIP_NAME_BLANK)
  })
  it('add-trip', () => {
    const d = emptyTrips()
    const r = addTrip(d, '  Lisbon ', '2027-01-22', '2027-01-22', NOW, 'new')
    expect(r.trips).toEqual([{ id: 'new', name: 'Lisbon', start: '2027-01-22', end: '2027-01-22', updatedAt: NOW.toISOString() }])
    expect(d.trips).toEqual([])
  })
  it('update-trip', () => {
    const r = updateTrip(sampleData(), 'lis', ' Porto ', '2027-01-20', '2027-01-26', NOW)
    const t = r.trips.find((x: Trip) => x.id === 'lis')
    expect(t).toMatchObject({ name: 'Porto', start: '2027-01-20', end: '2027-01-26', updatedAt: NOW.toISOString() })
    fails(() => updateTrip(sampleData(), 'nope', 'X', '2027-01-20', '2027-01-26', NOW), NO_TRIP)
  })
  it('delete-trip', () => {
    const r = deleteTrip(sampleData(), 'lis', NOW)
    expect(r.trips.find((t: Trip) => t.id === 'lis')?.deleted).toBe(true)
    expect(r.trips.find((t: Trip) => t.id === 'snow')?.deleted).toBeUndefined()
    expect(r.bookings.every((b: Booking) => b.deleted === true && b.updatedAt === NOW.toISOString())).toBe(true)
    expect(r.todos.every((t: Todo) => t.deleted === true)).toBe(true)
    expect(r.bookings).toHaveLength(4)
  })
  it('add-todo', () => {
    const r = addTodo(sampleData(), 'lis', ' Pack adapters ', NOW, 'n')
    expect(r.todos.at(-1)).toEqual({ id: 'n', tripId: 'lis', title: 'Pack adapters', done: false, updatedAt: NOW.toISOString() })
    fails(() => addTodo(sampleData(), 'lis', '  ', NOW, 'n'), TODO_BLANK)
    fails(() => addTodo(sampleData(), 'gone', 'Pack', NOW, 'n'), NO_TRIP)
  })
  it('toggle-todo', () => {
    const r = toggleTodo(sampleData(), 't1', NOW)
    expect(r.todos.find((t: Todo) => t.id === 't1')).toMatchObject({ done: true, updatedAt: NOW.toISOString() })
    expect(toggleTodo(r, 't1', NOW).todos.find((t: Todo) => t.id === 't1')?.done).toBe(false)
    expect(toggleTodo(sampleData(), 'nope', NOW)).toEqual(sampleData())
  })
  it('delete-todo', () => {
    const r = deleteTodo(sampleData(), 't1', NOW)
    expect(r.todos.find((t: Todo) => t.id === 't1')).toMatchObject({ deleted: true, updatedAt: NOW.toISOString() })
  })
  it('live', () => {
    const gone = deleteTrip(sampleData(), 'lis', NOW)
    fails(() => updateTrip(gone, 'lis', 'X', '2027-01-20', '2027-01-26', NOW), NO_TRIP)
    fails(() => addTodo(gone, 'lis', 'Pack', NOW, 'n'), NO_TRIP)
  })
  it('by-id', () => {
    const d = deleteTrip(sampleData(), 'lis', NOW)
    const r = updateTrip(d, 'snow', 'Snowdon', '2027-03-12', '2027-03-14', NOW)
    expect(r.trips.find((t: Trip) => t.id === 'snow')?.name).toBe('Snowdon')
    expect(r.trips.find((t: Trip) => t.id === 'lis')).toMatchObject({ name: 'Lisbon', deleted: true })
    const gone = deleteTrip(d, 'snow', NOW)
    expect(gone.trips.find((t: Trip) => t.id === 'snow')?.deleted).toBe(true)
  })
})
