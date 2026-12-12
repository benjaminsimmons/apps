import { describe, expect, it } from 'vitest'
import { byName, live, mergeRecords, touch, type Rec } from '../src/shared/records.ts'

type Note = Rec & { text: string }
const n = (id: string, updatedAt: string, text: string, deleted?: boolean): Note =>
  deleted ? { id, updatedAt, text, deleted } : { id, updatedAt, text }

describe('records', () => {
  it('touch-copies', () => {
    const r = n('a', '2027-01-01T00:00:00.000Z', 'x')
    const t = touch(r, new Date('2027-02-03T04:05:06.000Z'))
    expect(t).toEqual({ id: 'a', updatedAt: '2027-02-03T04:05:06.000Z', text: 'x' })
    expect(r.updatedAt).toBe('2027-01-01T00:00:00.000Z')
    expect(t).not.toBe(r)
  })
  it('merge-keeps-both', () => {
    const out = mergeRecords([n('a', '2027-01-01T00:00:00.000Z', 'a')], [n('b', '2027-01-01T00:00:00.000Z', 'b')])
    expect(out.map((r: Note) => r.id)).toEqual(['a', 'b'])
  })
  it('merge-newer-wins', () => {
    const older = n('a', '2027-01-01T00:00:00.000Z', 'old')
    const newer = n('a', '2027-01-02T00:00:00.000Z', 'new')
    expect(mergeRecords([older], [newer])[0].text).toBe('new')
    expect(mergeRecords([newer], [older])[0].text).toBe('new')
    const same = n('a', '2027-01-01T00:00:00.000Z', 'theirs')
    expect(mergeRecords([older], [same])[0].text).toBe('old')
  })
  it('merge-keeps-deleted', () => {
    const edit = n('a', '2027-01-01T00:00:00.000Z', 'edit')
    const gone = n('a', '2027-01-02T00:00:00.000Z', 'edit', true)
    expect(mergeRecords([edit], [gone])[0].deleted).toBe(true)
    const laterEdit = n('a', '2027-01-03T00:00:00.000Z', 'back')
    expect(mergeRecords([gone], [laterEdit])[0].deleted).toBeUndefined()
  })
  it('merge-order', () => {
    const mine = [n('c', '2027-01-01T00:00:00.000Z', 'c'), n('a', '2027-01-01T00:00:00.000Z', 'a')]
    const theirs = [n('b', '2027-01-01T00:00:00.000Z', 'b'), n('a', '2027-01-05T00:00:00.000Z', 'a2'), n('d', '2027-01-01T00:00:00.000Z', 'd')]
    const out = mergeRecords(mine, theirs)
    expect(out.map((r: Note) => r.id)).toEqual(['c', 'a', 'b', 'd'])
    expect(out[1].text).toBe('a2')
  })
  it('live-hides-deleted', () => {
    const rs = [n('a', '2027-01-01T00:00:00.000Z', 'a'), n('b', '2027-01-01T00:00:00.000Z', 'b', true), n('c', '2027-01-01T00:00:00.000Z', 'c')]
    expect(live(rs).map((r: Note) => r.id)).toEqual(['a', 'c'])
  })
  it('by-name', () => {
    expect([{ name: 'b' }, { name: 'A' }, { name: 'c' }].sort(byName).map((x) => x.name)).toEqual(['A', 'b', 'c'])
  })
})
