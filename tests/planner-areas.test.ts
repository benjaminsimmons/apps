import { describe, expect, it } from 'vitest'
import { addArea, deleteArea, renameArea, setAreaArchived } from '../src/planner/areas.ts'
import { T1, sampleData } from './planner-fixtures.ts'

describe('planner areas', () => {
  it('add-rename', () => {
    const d = addArea(sampleData(), ' Home ', 'h', T1)
    expect(d.areas).toEqual([{ id: 'h', name: 'Home', updatedAt: T1.toISOString() }])
    expect(() => addArea(d, 'home', 'x', T1)).toThrow('You already have an area called "Home".')
    expect(renameArea(d, 'h', 'House', T1).areas[0].name).toBe('House')
    expect(() => renameArea(d, 'h', ' ', T1)).toThrow('Give the area a name.')
  })
  it('archive-delete', () => {
    const d = addArea(sampleData(), 'Home', 'h', T1)
    d.lists[0].areaId = 'h'
    const archived = setAreaArchived(d, 'h', true, T1)
    expect(archived.areas[0].archived).toBe(true)
    expect('archived' in setAreaArchived(archived, 'h', false, T1).areas[0]).toBe(false)
    const gone = deleteArea(d, 'h', T1)
    expect(gone.areas[0].deleted).toBe(true)
    expect(gone.lists[0].areaId).toBeNull()
  })
})
