import { describe, expect, it } from 'vitest'
import { listActions } from '../src/planner/listActions.ts'
import { actionRun } from './planner-action-run.ts'
import { T1, sampleData } from './planner-fixtures.ts'

describe('planner listActions', () => {
  it('lists', () => {
    const { h, run, newId } = actionRun(sampleData(), T1)
    const a = listActions(run, newId)
    expect(a.addList('Garden')).toBe(true)
    expect(a.addList('')).toBe(false)
    a.renameList('id1', 'Yard')
    a.orderLists(['id1', 'shop', 'tasks'])
    expect(h.data.lists.find((l) => l.id === 'id1')?.name).toBe('Yard')
    a.deleteList('id1')
    expect(h.data.lists.find((l) => l.id === 'id1')?.deleted).toBe(true)
  })
  it('layouts', () => {
    const { h, run, newId } = actionRun(sampleData(), T1)
    const a = listActions(run, newId)
    a.addLayout('Short')
    expect(h.data.settings.layouts?.map((l) => l.name)).toEqual(['Short'])
    a.editLayout('id1', { name: 'Brief' })
    expect(h.data.settings.layouts?.map((l) => l.name)).toEqual(['Brief'])
  })
})
