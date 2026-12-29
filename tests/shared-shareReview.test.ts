// Two people's copies of Trip planner, passed back and forth as the files they share.
import { describe, expect, it } from 'vitest'
import { putBack, takeIn } from '../src/shared/shareIncoming.ts'
import { chosenKeys, type Choice, type Records } from '../src/shared/shareParts.ts'
import { parsePart, partName, partText } from '../src/shared/sharePartFile.ts'
import { marksFrom } from '../src/shared/shareMarks.ts'
import { answersTo, newKeys, sortIncoming, type Change } from '../src/shared/shareReview.ts'
import { newTerms, parseTerms, withAnswers, withGot, withSeen, type Terms } from '../src/shared/shareTerms.ts'
import { SHARE_TRIPS as app } from '../src/trip/shareTrips.ts'
import { exportJson, parseJson } from '../src/trip/transfer.ts'
import { emptyTrips, type Todo, type Trip, type TripData } from '../src/trip/types.ts'

const at = (day: number) => `2027-01-0${day}T00:00:00.000Z`
const trip = (id: string, day = 1, more: Partial<Trip> = {}): Trip => ({ id, name: id, start: '2027-03-01', end: '2027-03-05', updatedAt: at(day), ...more })
const todo = (id: string, tripId: string, day = 1, more: Partial<Todo> = {}): Todo => ({ id, tripId, title: id, done: false, updatedAt: at(day), ...more })
const check = (records: Parameters<typeof app.withRecords>[1]) => app.toRecords(parseJson(exportJson(app.withRecords(emptyTrips(), { ...app.toRecords(emptyTrips()), ...records }))))

/** `last` is what they last sent, and `copy` what they last read of the other's. */
interface Person { data: TripData; terms: Terms; last: Records | null; copy: Records | null }
const person = (data: Partial<TripData>, choice: Choice, decide = false): Person => ({ data: { ...emptyTrips(), ...data }, terms: newTerms(choice, decide), last: null, copy: null })
const fileOf = (p: Person) => { const file = parsePart(app, partText(app, p.data, p.terms, p.last, p.copy), check)!; p.last = file.records; return file }
/** One person reads the other's file, as the minute check does. */
function reads(me: Person, other: Person): { me: Person; review: Change[] } {
  const copy = fileOf(other).records
  const { take, review } = sortIncoming(app, me.data, copy, me.terms, me.last)
  return { me: { ...me, copy, data: takeIn(app, me.data, take), terms: withGot(me.terms, newKeys(app, me.terms, take)) }, review }
}
const states = (me: Person, other: Person) => marksFrom(app, me.data, fileOf(other), me.terms, me.last).map((m) => m.id + ' ' + m.state)
const accept = (me: Person, c: Change): Person => ({ ...me, data: takeIn(app, me.data, c.parts), terms: withAnswers(withGot(me.terms, newKeys(app, me.terms, c.parts)), answersTo(c, true)) })
const refuse = (me: Person, c: Change): Person => ({ ...me, data: putBack(app, me.data, c.parts, new Date(at(5))), terms: withAnswers(me.terms, answersTo(c, false)) })

function pair() {
  const main = person({ trips: [trip('lisbon'), trip('secret')], todos: [todo('pack', 'lisbon')] }, { all: false, keys: ['lisbon'] }, true)
  const { me: sam } = reads(person({ trips: [trip('own')] }, { all: false, keys: [] }), main)
  return { main, sam }
}

describe('sharing between two people', () => {
  it('file: named for the person, and says nothing of what they were not given', () => {
    const { main } = pair()
    expect(partName('a@b.com-trip-planner.json', "Sam.O'Neil@example.com")).toBe('a@b.com-trip-planner-for-sam.o_neil@example.com.json')
    expect(partText(app, main.data, main.terms)).not.toMatch(/secret/)
    expect(parsePart(app, exportJson(main.data), check)).toBeNull()
    expect(() => parsePart(app, JSON.stringify({ part: true, records: { trips: [{ id: 'x' }] } }), check)).toThrow()
  })
  it('back: what came from someone goes back to them, and nothing else does', () => {
    const { main, sam } = pair()
    expect(sam.data.trips.map((t) => t.id)).toEqual(['own', 'lisbon'])
    expect(chosenKeys(app, sam.data, sam.terms.choice)).toEqual(['lisbon'])
    expect(partText(app, sam.data, sam.terms)).not.toMatch(/own/)
    expect(reads(main, sam).review).toEqual([])
    expect(states(sam, main)).toEqual([])
  })
  it('accept: a change waits, marked for both, then both copies are the same', () => {
    const { main, sam } = pair()
    sam.data.todos = [todo('pack', 'lisbon', 2, { title: 'Pack warm' }), todo('tram', 'lisbon', 2)]
    const seen = reads(main, sam)
    expect(seen.me.data).toEqual(main.data)
    expect(seen.review.map((c) => [c.id, c.newItem])).toEqual([['todos pack', false], ['todos tram', false]])
    expect(states(sam, main)).toEqual(['pack waiting', 'tram waiting'])
    const done = seen.review.reduce(accept, main)
    expect(done.data.todos).toEqual(sam.data.todos)
    expect(reads(done, sam).review).toEqual([])
    expect(states(sam, done)).toEqual(['pack accepted', 'tram accepted'])
    expect(states({ ...sam, terms: withSeen(sam.terms, done.terms.answers) }, done)).toEqual([])
  })
  it('refuse: a changed or deleted thing goes back in both copies; a new one stays with them and is not asked about again', () => {
    const { main, sam } = pair()
    sam.data.todos = [todo('pack', 'lisbon', 9, { deleted: true }), todo('tram', 'lisbon', 9)]
    const done = reads(main, sam).review.reduce(refuse, main)
    expect(done.data.todos).toMatchObject([{ id: 'pack', title: 'pack' }])
    expect(reads(done, sam).review).toEqual([])
    const after = reads(sam, done).me
    expect(after.data.todos.map((t) => [t.id, t.deleted ?? false])).toEqual([['pack', false], ['tram', false]])
    expect(states(after, done)).toEqual(['tram refused', 'pack refused'])
    after.data.todos = after.data.todos.map((t) => (t.id === 'tram' ? { ...t, title: 'Tram 28', updatedAt: '2027-02-01T00:00:00.000Z' } : t))
    expect(reads(done, after).review.map((c) => c.id)).toEqual(['todos tram'])
  })
  it('refuse a new trip: changed later it is asked about whole, and accepting then brings all of it', () => {
    const { main, sam } = pair()
    sam.data = { ...sam.data, trips: [...sam.data.trips, trip('rome', 2)], todos: [...sam.data.todos, todo('visa', 'rome', 2)] }
    sam.terms.choice.keys.push('rome')
    const done = refuse(main, reads(main, sam).review[0])
    expect(reads(done, sam).review).toEqual([])
    // Still refused when the main person stops deciding.
    expect(reads({ ...done, terms: { ...done.terms, decide: false } }, sam).me.data.trips.some((t) => t.id === 'rome')).toBe(false)
    sam.data.todos = [...sam.data.todos, todo('tram', 'rome', 3)]
    const { review } = reads(done, sam)
    expect(review.map((c) => c.parts.map((p) => p.theirs.id))).toEqual([['rome', 'visa', 'tram']])
    const after = accept(done, review[0])
    expect(after.data.todos.map((t) => t.id)).toEqual(['pack', 'visa', 'tram'])
    expect(reads(after, sam).review).toEqual([])
    expect(states(sam, after)).toEqual(['rome accepted', 'visa accepted', 'tram accepted'])
  })
  it('waiting: my changing the same thing does not lose theirs; both stay once accepted, and mine once refused', () => {
    const { main, sam } = pair()
    fileOf(main)
    sam.data.todos = [todo('pack', 'lisbon', 2, { title: 'Pack warm' })]
    const start = reads(main, sam).me
    start.data = { ...start.data, todos: [todo('pack', 'lisbon', 4, { done: true })] }
    // They keep seeing the version they changed, so theirs is not replaced while it waits.
    expect(fileOf(start).records.todos).toMatchObject([{ title: 'pack', done: false }])
    expect(reads(sam, start).me.data.todos).toMatchObject([{ title: 'Pack warm' }])
    const { review } = reads(start, sam)
    expect(review).toHaveLength(1)
    const yes = accept(start, review[0])
    expect(yes.data.todos).toMatchObject([{ title: 'Pack warm', done: true }])
    expect(reads(sam, yes).me.data.todos).toMatchObject([{ title: 'Pack warm', done: true }])
    expect(reads(yes, reads(sam, yes).me).review).toEqual([])
  })
  it('waiting: refused after my own change, theirs goes back to mine as it is now', () => {
    const { main, sam } = pair()
    fileOf(main)
    sam.data.todos = [todo('pack', 'lisbon', 2, { title: 'Pack warm' })]
    main.data = { ...main.data, todos: [todo('pack', 'lisbon', 4, { done: true })] }
    const no = refuse(main, reads(main, sam).review[0])
    const after = reads(sam, no).me
    expect(after.data.todos).toMatchObject([{ title: 'pack', done: true }])
    expect(reads(no, after).review).toEqual([])
    expect(states(after, no)).toEqual(['pack refused'])
  })
  it('new thing: a whole new trip is one change, and after it is accepted changes to it go both ways', () => {
    const { main, sam } = pair()
    sam.data = { ...sam.data, trips: [...sam.data.trips, trip('kyoto', 2)], todos: [...sam.data.todos, todo('visa', 'kyoto', 2)] }
    sam.terms.choice.keys.push('kyoto')
    const { review } = reads(main, sam)
    expect(review.map((c) => [c.id, c.newItem, c.parts.length])).toEqual([['all kyoto', true, 2]])
    expect(states(sam, main)).toEqual(['kyoto waiting', 'visa waiting'])
    const done = accept(main, review[0])
    done.data.trips = done.data.trips.map((t) => (t.id === 'kyoto' ? { ...t, name: 'Kyoto', updatedAt: at(4) } : t))
    expect(reads(sam, done).me.data.trips.find((t) => t.id === 'kyoto')?.name).toBe('Kyoto')
  })
  it('untick: what they have stays, updates stop both ways, and nothing is left waiting', () => {
    const { main, sam } = pair()
    main.terms = newTerms({ all: false, keys: [] }, true)
    main.data.trips = [trip('lisbon', 3, { name: 'Moved' })]
    sam.data.todos = [todo('pack', 'lisbon', 4, { done: true })]
    expect(reads(sam, main).me.data.trips.find((t) => t.id === 'lisbon')?.name).toBe('lisbon')
    expect(reads(main, sam).review).toEqual([])
    expect(states(sam, main)).toEqual([])
  })
  it('both: with nobody deciding, the newest change wins and nothing waits', () => {
    const { main, sam } = pair()
    main.terms.decide = false
    sam.data.todos = [todo('pack', 'lisbon', 2, { done: true })]
    expect(reads(main, sam)).toMatchObject({ review: [], me: { data: { todos: [{ id: 'pack', done: true }] } } })
    expect(states(sam, main)).toEqual([])
  })
  it('terms: read back as saved, and refusals outlast accepted answers', () => {
    const many = withAnswers(newTerms({ all: true, keys: [] }, true), Array.from({ length: 300 }, (_, i) => ({ collection: 'todos', id: String(i), at: at(1), ok: i % 2 === 0 })))
    expect([many.answers.filter((a) => a.ok).length, many.answers.filter((a) => !a.ok).length]).toEqual([100, 150])
    expect(parseTerms(JSON.parse(JSON.stringify(many)))).toEqual(many)
    expect(parseTerms(undefined)).toBeNull()
  })
})
