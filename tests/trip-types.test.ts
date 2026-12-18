import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BOOKING_TYPES, TYPE_LABELS, TripError, emptyTrips, type TripData } from '../src/trip/types.ts'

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
  it('imports', () => {
    const imports = readFileSync('src/trip/types.ts', 'utf8').split('\n').filter((l) => l.startsWith('import '))
    expect(imports).toEqual(["import type { Rec } from '../shared/records.ts'", "import type { DateString } from '../shared/dates.ts'", "import type { SavedPage } from '../shared/savedPages.ts'"])
  })
  it('pages', () => {
    const data: TripData = { ...emptyTrips(), pages: [{ id: 'pg1', updatedAt: '2027-01-01T00:00:00.000Z', name: 'My chart', html: '<html></html>', savedOn: '2027-01-01' }] }
    expect(data.pages?.[0].name).toBe('My chart')
    expect('pages' in emptyTrips()).toBe(false)
  })
  it('types', () => {
    expect(BOOKING_TYPES).toEqual(['flight', 'stay', 'train', 'car', 'activity', 'other'])
    expect(TYPE_LABELS.stay).toBe('Stay')
    expect(TYPE_LABELS.flight).toBe('Flight')
  })
})
