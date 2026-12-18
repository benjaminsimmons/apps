import type { Trip } from '../src/trip/types.ts'
import { describe, expect, it } from 'vitest'
import { BAD_BACKUP, exportJson, mergeData, parseJson } from '../src/trip/transfer.ts'
import { TripError } from '../src/trip/types.ts'
import { sampleData, sampleTrip } from './trip-fixtures.ts'

const bad = (text: string) => {
  try { parseJson(text) } catch (e) {
    expect(e instanceof TripError).toBe(true)
    expect((e as Error).message).toBe(BAD_BACKUP)
    return
  }
  throw new Error('expected BAD_BACKUP for ' + text.slice(0, 60))
}

describe('trip transfer', () => {
  it('export', () => {
    expect(exportJson(sampleData())).toBe(JSON.stringify(sampleData(), null, 2))
  })
  it('parse', () => {
    expect(parseJson(JSON.stringify({ ...sampleData(), extra: 1 }))).toEqual(sampleData())
  })
  it('parse-check', () => {
    const d = sampleData()
    bad('not json')
    bad('[]')
    bad(JSON.stringify({ ...d, version: 2 }))
    bad(JSON.stringify({ ...d, trips: {} }))
    bad(JSON.stringify({ version: 1, trips: [], bookings: [] }))
    bad(JSON.stringify({ ...d, trips: [{ ...d.trips[0], name: 3 }] }))
    bad(JSON.stringify({ ...d, bookings: [{ ...d.bookings[0], type: 'boat' }] }))
    bad(JSON.stringify({ ...d, bookings: [{ ...d.bookings[0], booked: 'yes' }] }))
    bad(JSON.stringify({ ...d, bookings: [{ ...d.bookings[0], time: undefined }] }))
    bad(JSON.stringify({ ...d, todos: [{ ...d.todos[0], done: 1 }] }))
    bad(JSON.stringify({ ...d, todos: [{ ...d.todos[0], deleted: 'no' }] }))
    expect(parseJson(JSON.stringify({ ...d, todos: [{ ...d.todos[0], deleted: true }] })).todos[0].deleted).toBe(true)
  })
  it('round-trip', () => {
    expect(parseJson(exportJson(sampleData()))).toEqual(sampleData())
  })
  it('merge', () => {
    const mine = sampleData()
    const theirs = sampleData()
    theirs.trips = [sampleTrip('lis', { name: 'Lisbon and Porto', updatedAt: '2027-01-05T00:00:00.000Z' }), sampleTrip('new', { name: 'Bath' })]
    const m = mergeData(mine, theirs)
    expect(m.version).toBe(1)
    expect(m.trips.map((t: Trip) => t.name)).toEqual(['Lisbon and Porto', 'Snowdonia', 'Bath'])
    expect(m.bookings).toHaveLength(4)
    expect(m.todos).toHaveLength(2)
  })
  it('pages', () => {
    const page = { id: 'pg1', updatedAt: '2027-01-01T00:00:00.000Z', name: 'My chart', html: '<html></html>', savedOn: '2027-01-01' }
    expect('pages' in parseJson(exportJson(sampleData()))).toBe(false)
    const d = { ...sampleData(), pages: [page, { ...page, id: 'pg2', deleted: true }] }
    expect(parseJson(exportJson(d))).toEqual(d)
    for (const wrong of [{ html: 3 }, { name: null }, { savedOn: 1 }, { deleted: 'yes' }]) bad(JSON.stringify({ ...sampleData(), pages: [{ ...page, ...wrong }] }))
    bad(JSON.stringify({ ...sampleData(), pages: 'my chart' }))
    const later = { ...page, updatedAt: '2027-02-01T00:00:00.000Z', name: 'Renamed' }
    expect(mergeData({ ...sampleData(), pages: [page] }, { ...sampleData(), pages: [later] }).pages).toEqual([later])
    expect(mergeData(sampleData(), { ...sampleData(), pages: [page] }).pages).toEqual([page])
    expect('pages' in mergeData(sampleData(), sampleData())).toBe(false)
  })
})
