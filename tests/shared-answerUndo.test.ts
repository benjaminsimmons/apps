import { describe, expect, it } from 'vitest'
import { changedCount, putBack, sameRecord } from '../src/shared/answerUndo.ts'

interface Item { id: string; updatedAt: string; deleted?: boolean; name: string }
const T0 = '2026-12-01T00:00:00.000Z'
const T1 = '2027-01-03T09:00:00.000Z'
const T2 = '2027-01-03T09:05:00.000Z'
const before: Item[] = [{ id: 'a', updatedAt: T0, name: 'Soup' }, { id: 'b', updatedAt: T0, name: 'Pie' }, { id: 'c', updatedAt: T0, name: 'Stew' }]
// Gemini's file renamed b, kept a and c as they were (only restamped) and added d.
const after: Item[] = [
  { id: 'a', updatedAt: T1, name: 'Soup' }, { id: 'b', updatedAt: T1, name: 'Fish pie' },
  { id: 'c', updatedAt: T1, name: 'Stew' }, { id: 'd', updatedAt: T1, name: 'Tacos' },
]

describe('answerUndo', () => {
  it('same', () => {
    expect(sameRecord(before[0], after[0])).toBe(true)
    expect(sameRecord(before[1], after[1])).toBe(false)
  })
  it('count', () => {
    expect(changedCount(before, after)).toBe(2)
    expect(changedCount(before, [...after, { id: 'e', updatedAt: T1, name: 'Gone', deleted: true }])).toBe(2)
    expect(changedCount(before, before)).toBe(0)
  })
  it('put-back', () => {
    const current: Item[] = [...after.slice(0, 3), { id: 'x', updatedAt: T2, name: 'Mine' }, after[3]]
    const out = putBack(before, after, current, T2)
    expect(out).toEqual([
      { id: 'a', updatedAt: T1, name: 'Soup' },
      { id: 'b', updatedAt: T2, name: 'Pie' },
      { id: 'c', updatedAt: T1, name: 'Stew' },
      { id: 'x', updatedAt: T2, name: 'Mine' },
      { id: 'd', updatedAt: T2, name: 'Tacos', deleted: true },
    ])
    expect(current[1].name).toBe('Fish pie')
  })
  it('put-back: records missing from current are added at the end', () => {
    const out = putBack(before, after, [], T2)
    expect(out.map((r: Item) => [r.id, r.name, r.deleted === true])).toEqual([['b', 'Pie', false], ['d', 'Tacos', true]])
  })
})
