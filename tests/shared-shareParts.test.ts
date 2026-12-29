import { describe, expect, it } from 'vitest'
import { incoming as anyIncoming, putBack, takeIn, type Before } from '../src/shared/shareIncoming.ts'
import type { Choice, Records } from '../src/shared/shareParts.ts'
import { sentRecords } from '../src/shared/shareSent.ts'
import { newTerms } from '../src/shared/shareTerms.ts'
import { SHARE_TRIPS as app } from '../src/trip/shareTrips.ts'
import { emptyTrips, type Todo, type Trip, type TripData } from '../src/trip/types.ts'

const incoming = (_: unknown, data: TripData, from: Records, choice: Choice, before: Before = { last: null, decide: false }) => anyIncoming(app, data, from, choice, before)
const chosenRecords = (_: unknown, data: TripData, choice: Choice, last: Records | null = null) => sentRecords(app, data, newTerms(choice, false), last, null)
const at = (day: number) => `2027-01-0${day}T00:00:00.000Z`
const trip = (id: string, day = 1, more: Partial<Trip> = {}): Trip => ({ id, name: id, start: '2027-03-01', end: '2027-03-05', updatedAt: at(day), ...more })
const todo = (id: string, tripId: string, day = 1, more: Partial<Todo> = {}): Todo => ({ id, tripId, title: id, done: false, updatedAt: at(day), ...more })
const mine: TripData = { ...emptyTrips(), trips: [trip('lisbon'), trip('secret')], todos: [todo('pack', 'lisbon'), todo('gift', 'secret')], pages: [] }
const LISBON: Choice = { all: false, keys: ['lisbon'] }
const ids = (list: { theirs: { id: string } }[]) => list.map((c) => c.theirs.id)
const theirs = (more: Partial<TripData>) => app.toRecords({ ...emptyTrips(), ...more })

describe('shareParts', () => {
  it('chosen: only what is ticked goes, with what belongs to it, and nothing about the rest', () => {
    const out = chosenRecords(app, mine, LISBON)
    expect([out.trips.map((t) => t.id), out.todos.map((t) => t.id)]).toEqual([['lisbon'], ['pack']])
    expect(JSON.stringify(out)).not.toMatch(/secret|gift/)
  })
  it('chosen: everything takes in later trips too, but saved pages only when ticked', () => {
    const page = { id: 'p', updatedAt: at(1) } as never
    const all = chosenRecords(app, { ...mine, trips: [...mine.trips, trip('new')], pages: [page] }, { all: true, keys: [] })
    expect(all.trips.map((t) => t.id)).toEqual(['lisbon', 'secret', 'new'])
    expect(all.pages).toEqual([])
    expect(chosenRecords(app, { ...mine, pages: [page] }, { all: true, keys: ['pages'] }).pages).toHaveLength(1)
  })
  it('chosen: a deletion goes only for what they were sent, and says nothing but which record went', () => {
    const gone = { ...mine, trips: [trip('lisbon', 2, { deleted: true, name: 'SURPRISE' }), trip('old', 2, { deleted: true, name: 'LONG AGO' })], todos: [todo('pack', 'lisbon', 2, { deleted: true, title: 'SURPRISE' })] }
    expect(chosenRecords(app, gone, { all: true, keys: [] })).toMatchObject({ trips: [], todos: [] })
    const out = chosenRecords(app, gone, { all: true, keys: [] }, chosenRecords(app, mine, LISBON))
    expect(out.trips).toEqual([{ id: 'lisbon', updatedAt: at(2), deleted: true }])
    expect(out.todos).toEqual([{ id: 'pack', updatedAt: at(2), deleted: true }])
  })
  it('chosen: a record older than the one last sent, from a device that is behind, does not replace it', () => {
    const last = chosenRecords(app, { ...mine, trips: [trip('lisbon', 5, { name: 'Porto' })] }, LISBON)
    expect(chosenRecords(app, mine, LISBON, last).trips).toEqual(last.trips)
  })
  it('incoming: their newer changes and new things come in; older ones do not', () => {
    const list = incoming(app, mine, theirs({ trips: [trip('lisbon', 1), trip('kyoto')], todos: [todo('pack', 'lisbon', 2), todo('visa', 'kyoto')] }), LISBON)
    expect(ids(list)).toEqual(['kyoto', 'pack', 'visa'])
    expect(takeIn(app, mine, list).todos.map((t) => t.id)).toEqual(['pack', 'gift', 'visa'])
  })
  it('incoming: nobody can change, delete, add to or move out of what they were not given', () => {
    expect(incoming(app, mine, theirs({
      trips: [trip('secret', 5, { deleted: true })],
      todos: [todo('gift', 'secret', 5), todo('gift', 'lisbon', 5), todo('spy', 'secret', 5), todo('pack', 'secret', 5)],
    }), LISBON)).toEqual([])
  })
  it('incoming: a private thing I deleted is still closed to them', () => {
    const gone = { ...mine, trips: [mine.trips[0], trip('secret', 2, { deleted: true })] }
    expect(incoming(app, gone, theirs({ trips: [trip('secret', 5)], todos: [todo('spy', 'secret', 5)] }), LISBON)).toEqual([])
  })
  it('put-back: a refused change goes back to my version in both copies; a refused new thing stays with them', () => {
    const list = incoming(app, mine, theirs({ trips: [trip('lisbon', 9, { name: 'Porto' }), trip('kyoto', 9)] }), LISBON)
    const next = putBack(app, mine, list, new Date(at(3)))
    expect(next.trips.map((t) => t.name)).toEqual(['lisbon', 'secret'])
    expect(next.trips[0].updatedAt > at(9)).toBe(true)
    expect(incoming(app, next, theirs({ trips: [trip('lisbon', 9, { name: 'Porto' })] }), LISBON)).toEqual([])
    expect(putBack(app, mine, [], new Date(at(3)))).toBe(mine)
  })
})
