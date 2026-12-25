import { describe, expect, it } from 'vitest'
import { reviewItems, sameContent, takeChosen } from '../src/shared/review.ts'
import type { Rec } from '../src/shared/records.ts'

interface Item extends Rec { name: string; tags?: string[] }
const OLD = '2027-01-01T00:00:00.000Z'
const NOW = new Date('2027-02-01T09:00:00.000Z')
const item = (id: string, name: string, over: Partial<Item> = {}): Item => ({ id, name, updatedAt: OLD, ...over })

describe('review', () => {
  it('same-content', () => {
    expect(sameContent({ id: 'a', updatedAt: '1', x: { b: 1, a: 2 } } as Rec, { x: { a: 2, b: 1 }, updatedAt: '2', id: 'a' } as Rec)).toBe(true)
    expect(sameContent(item('a', 'A', { tags: ['a', 'b'] }), item('a', 'A', { tags: ['b', 'a'] }))).toBe(false)
    expect(sameContent(item('a', 'A'), item('a', 'B'))).toBe(false)
  })

  it('review: new, changed, same, removed, in arriving order, first of a repeated id only', () => {
    const mine = [item('a', 'Apple'), item('b', 'Bean'), item('c', 'Corn'), item('gone', 'Gone', { deleted: true })]
    const theirs = [
      item('z', 'Zucchini'), item('b', 'Broad bean', { updatedAt: 'x' }), item('a', 'Apple', { updatedAt: 'y' }),
      item('c', 'Corn', { deleted: true }), item('gone', 'Back'), item('never', 'Never', { deleted: true }), item('z', 'Again'),
    ]
    const rows = reviewItems(mine, theirs)
    expect(rows.map((r) => [r.id, r.kind])).toEqual([['z', 'new'], ['b', 'changed'], ['a', 'same'], ['c', 'removed'], ['gone', 'new']])
    expect(rows[0].mine).toBeNull()
    expect(rows[1].mine).toEqual(mine[1])
    expect(rows[1].theirs.name).toBe('Broad bean')
    expect(rows[4].mine).toBeNull()
  })

  it('take: only chosen rows change anything, stamped now, in place or at the end', () => {
    const mine = [item('a', 'Apple'), item('b', 'Bean'), item('c', 'Corn'), item('gone', 'Gone', { deleted: true })]
    const before = JSON.stringify(mine)
    const rows = reviewItems(mine, [item('z', 'Zucchini'), item('b', 'Broad bean'), item('a', 'Apple'), item('c', 'Corn', { deleted: true }), item('gone', 'Back'), item('y', 'Yam')])
    const now = NOW.toISOString()
    const out = takeChosen(mine, rows, ['z', 'b', 'a', 'c', 'gone', 'missing'], NOW)
    expect(out).toEqual([
      item('a', 'Apple'), item('b', 'Broad bean', { updatedAt: now }), item('c', 'Corn', { deleted: true, updatedAt: now }),
      item('gone', 'Back', { updatedAt: now }), item('z', 'Zucchini', { updatedAt: now }),
    ])
    expect(JSON.stringify(mine)).toBe(before)
    expect(takeChosen(mine, rows, [], NOW)).toEqual(mine)
  })
})
