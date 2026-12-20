import { describe, expect, it } from 'vitest'
import { liveAreas, orderAreas } from '../src/planner/areaOrder.ts'
import { T1, sampleData } from './planner-fixtures.ts'

const data = () => ({ ...sampleData(), areas: ['a', 'b', 'c'].map((id) => ({ id, name: id, updatedAt: T1.toISOString() })) })

describe('planner areaOrder', () => {
  it('order', () => {
    expect(liveAreas(orderAreas(data(), ['c', 'a', 'b'], T1)).map((a) => a.id)).toEqual(['c', 'a', 'b'])
    expect(() => orderAreas(data(), ['a', 'gone'], T1)).toThrow('That area no longer exists.')
    expect(() => orderAreas(data(), ['a', 'a'], T1)).toThrow('Name each area once.')
  })
  it('live: deleted areas are left out', () => {
    const d = data()
    d.areas[1] = { ...d.areas[1], deleted: true } as typeof d.areas[number]
    expect(liveAreas(d).map((a) => a.id)).toEqual(['a', 'c'])
  })
})
