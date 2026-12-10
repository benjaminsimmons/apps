import { describe, expect, it } from 'vitest'
import { tripActions, type TripActions } from '../src/trip/actions.ts'
import { blankBooking } from '../src/trip/bookings.ts'
import { exportJson } from '../src/trip/transfer.ts'
import { deleteTrip } from '../src/trip/trips.ts'
import { TripError, emptyTrips, type TripData } from '../src/trip/types.ts'
import type { Change } from '../src/trip/useTrips.ts'
import { NOW, sampleData, sampleTrip } from './trip-fixtures.ts'

function harness(start: TripData = sampleData()): { a: TripActions; data: () => TripData; message: () => string } {
  let data = start
  let message = ''
  let n = 0
  const run = (change: Change): boolean => {
    try { data = change(data, NOW); message = ''; return true } catch (e) {
      if (e instanceof TripError) { message = e.message; return false }
      throw e
    }
  }
  return { a: tripActions(run, () => 'id' + String(++n)), data: () => data, message: () => message }
}

describe('trip actions', () => {
  it('add-trip', () => {
    const h = harness(emptyTrips())
    expect(h.a.addTrip('Lisbon', '2027-01-22', '2027-01-25')).toBe('id1')
    expect(h.data().trips[0]).toMatchObject({ id: 'id1', name: 'Lisbon', updatedAt: NOW.toISOString() })
    expect(h.a.addTrip('', '2027-01-22', '2027-01-25')).toBeNull()
    expect(h.message()).toBe('Give the trip a name.')
  })
  it('update-delete', () => {
    const h = harness()
    expect(h.a.updateTrip('lis', 'Porto', '2027-01-22', '2027-01-25')).toBe(true)
    expect(h.data().trips[0].name).toBe('Porto')
    expect(h.a.updateBooking('b1', { ...blankBooking('2027-01-23'), title: 'Train' })).toBe(true)
    expect(h.data().bookings[0].title).toBe('Train')
    expect(h.a.addTodo('lis', 'Pack')).toBe(true)
    expect(h.data().todos.at(-1)?.title).toBe('Pack')
    expect(h.a.toggleTodo('t1')).toBe(true)
    expect(h.data().todos[0].done).toBe(true)
    expect(h.a.deleteTodo('t1')).toBe(true)
    expect(h.data().todos[0].deleted).toBe(true)
    expect(h.a.deleteBooking('b2')).toBe(true)
    expect(h.data().bookings[1].deleted).toBe(true)
    expect(h.a.deleteTrip('snow')).toBe(true)
    expect(h.data().trips[1].deleted).toBe(true)
    expect(h.a.addTodo('lis', ' ')).toBe(false)
  })
  it('add-booking', () => {
    const h = harness()
    expect(h.a.addBooking('lis', { ...blankBooking('2027-01-24'), title: 'Fado night', time: '21:00' })).toBe('id1')
    expect(h.data().bookings.at(-1)).toMatchObject({ id: 'id1', tripId: 'lis', title: 'Fado night' })
    expect(h.a.addBooking('lis', { ...blankBooking('2027-02-24'), title: 'Late' })).toBeNull()
  })
  it('restore', () => {
    const backup = sampleData()
    backup.trips.push(sampleTrip('gone', { deleted: true }))
    const h = harness(emptyTrips())
    expect(h.a.restore(exportJson(backup))).toBe(2)
    expect(h.data().trips).toHaveLength(3)
    expect(h.data().bookings).toHaveLength(4)
    expect(h.a.restore('junk')).toBeNull()
    expect(h.message()).toBe('This file is not a Trip planner backup.')
  })
  it('import', () => {
    const h = harness(emptyTrips())
    const text = JSON.stringify({ trip: { name: 'Porto', start: '2027-05-01', end: '2027-05-03' }, bookings: [{ title: 'Train', date: '2027-05-01' }] })
    expect(h.a.importTrip(text)).toEqual({ tripId: 'id1', count: 1 })
    expect(h.data().bookings[0]).toMatchObject({ tripId: 'id1', title: 'Train' })
    expect(h.a.importTrip('nope')).toBeNull()
  })
  it('restore-wins', () => {
    const h = harness(deleteTrip(sampleData(), 'lis', NOW))
    expect(h.a.restore(exportJson(sampleData()))).toBe(2)
    expect(h.data().trips.find((t) => t.id === 'lis')?.deleted).toBeUndefined()
    expect(h.data().bookings.filter((b) => b.tripId === 'lis' && b.deleted !== true)).toHaveLength(4)
  })
  it('restore-replaces', () => {
    const flags: (boolean | undefined)[] = []
    let data = emptyTrips()
    const run = (change: Change, replaceUnreadable?: boolean): boolean => { flags.push(replaceUnreadable); data = change(data, NOW); return true }
    const a = tripActions(run, () => 'x')
    expect(a.restore(exportJson(sampleData()))).toBe(2)
    expect(a.addTodo('lis', 'Pack')).toBe(true)
    expect(flags).toEqual([true, undefined])
  })
})
