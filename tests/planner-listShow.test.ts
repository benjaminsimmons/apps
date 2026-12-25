import { describe, expect, it } from 'vitest'
import { listShow, setListShow } from '../src/planner/listShow.ts'
import { sampleData } from './planner-fixtures.ts'

const now = new Date('2027-03-05T10:00:00.000Z')

describe('planner list show', () => {
  it('read: a list shows as a list unless the grid was chosen, and an unknown value counts as a list', () => {
    const list = sampleData().lists[0]
    expect(listShow(list)).toBe('list')
    expect(listShow({ ...list, show: 'grid' })).toBe('grid')
    expect(listShow({ ...list, show: 'cards' as never })).toBe('list')
  })
  it('set: the grid is saved on the list with its change time, list takes it off, and a missing list is left alone', () => {
    const d = sampleData()
    const grid = setListShow(d, 'shop', 'grid', now)
    expect([grid.lists[1].show, grid.lists[1].updatedAt]).toEqual(['grid', now.toISOString()])
    expect(grid.lists[0]).toBe(d.lists[0])
    expect('show' in setListShow(grid, 'shop', 'list', now).lists[1]).toBe(false)
    expect(setListShow(d, 'nope', 'grid', now)).toBe(d)
  })
})
