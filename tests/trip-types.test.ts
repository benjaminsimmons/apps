import { describe, expect, it } from 'vitest'
import { BOOKING_TYPES, TYPE_LABELS, TripError, emptyTrips } from '../src/trip/types.ts'

describe('trip types', () => {
  it('empty', () => {
    expect(emptyTrips()).toEqual({ version: 1, trips: [], bookings: [], todos: [] })
    expect(emptyTrips()).not.toBe(emptyTrips())
  })
  it('error', () => {
    const e = new TripError('x')
    expect(e.message).toBe('x')
    expect(e).toBeInstanceOf(Error)
    expect(e).toBeInstanceOf(TripError)
  })
  it('types', () => {
    expect(BOOKING_TYPES).toEqual(['flight', 'stay', 'train', 'car', 'activity', 'other'])
    expect(TYPE_LABELS.stay).toBe('Stay')
    expect(TYPE_LABELS.flight).toBe('Flight')
  })
})
