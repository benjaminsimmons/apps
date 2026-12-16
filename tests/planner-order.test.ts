import { describe, expect, it } from 'vitest'
import { dropOn, rerank } from '../src/planner/order.ts'
import type { Ranked } from '../src/planner/order.ts'

const item = (id: string, rank?: number): Ranked => ({ id, rank, updatedAt: 'old' })

describe('order', () => {
  it('drop-down', () => {
    expect(dropOn(['a', 'b', 'c', 'd'], 'a', 'c')).toEqual(['b', 'c', 'a', 'd'])
  })
  it('drop-up', () => {
    expect(dropOn(['a', 'b', 'c', 'd'], 'd', 'b')).toEqual(['a', 'd', 'b', 'c'])
  })
  it('drop-same', () => {
    const order = ['a', 'b']
    expect(dropOn(order, 'a', 'a')).toEqual(['a', 'b'])
    expect(dropOn(order, 'x', 'a')).toEqual(['a', 'b'])
    expect(dropOn(order, 'a', 'x')).not.toBe(order)
  })
  it('rerank', () => {
    const items = [item('a'), item('b'), item('z', 9)]
    const out = rerank(items, ['b', 'a'], 'now')
    expect(out.map((i: Ranked) => [i.id, i.rank])).toEqual([['a', 2], ['b', 1], ['z', 9]])
    expect(out[2]).toBe(items[2])
  })
  it('rerank-touches-changed', () => {
    const items = [item('a', 1), item('b', 1)]
    const out = rerank(items, ['a', 'b'], 'now')
    expect(out[0]).toBe(items[0])
    expect(out[1]).toEqual({ id: 'b', rank: 2, updatedAt: 'now' })
  })
  it('pure', () => {
    const order = ['a', 'b', 'c']
    const items = [item('a', 3)]
    dropOn(order, 'a', 'c')
    rerank(items, ['a'], 'now')
    expect(order).toEqual(['a', 'b', 'c'])
    expect(items[0]).toEqual(item('a', 3))
  })
  it('rerank-field', () => {
    const out = rerank([item('a', 5), item('b')], ['b', 'a'], 'now', 'importantRank')
    expect(out.map((i: Ranked) => [i.id, i.rank, i.importantRank])).toEqual([['a', 5, 2], ['b', undefined, 1]])
  })
})
