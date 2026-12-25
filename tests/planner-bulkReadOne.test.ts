import { describe, expect, it } from 'vitest'
import { readBulkAction } from '../src/planner/bulkReadOne.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const data = sampleData([sampleTask('m', 'shop'), sampleTask('b', 'shop'), sampleTask('x', 'shop', { deleted: true })])
// Shopping is in Home; a third list, Away, is in Home too so that list order still has its own test; a deleted area cannot be used.
data.areas = [{ id: 'home', name: 'Home', updatedAt: '2027-03-01T00:00:00.000Z' }, { id: 'gone', name: 'Gone', updatedAt: '2027-03-01T00:00:00.000Z', deleted: true }]
data.lists = [data.lists[0], { ...data.lists[1], areaId: null }, { id: 'away', name: 'Away', areaId: 'home', updatedAt: '2027-03-01T00:00:00.000Z' }]
const read = (obj: Record<string, unknown>) => readBulkAction(obj, data)

describe('planner bulkReadOne', () => {
  it('valid: each kind is rebuilt with only its own fields', () => {
    expect(read({ kind: 'addTask', list: 'shop', title: ' Eggs ', due: 'soon', extra: 1 })).toEqual({ kind: 'addTask', list: 'shop', title: 'Eggs' })
    expect(read({ kind: 'addTask', list: 'shop', title: 'Eggs', due: '2027-03-04' })).toEqual({ kind: 'addTask', list: 'shop', title: 'Eggs', due: '2027-03-04' })
    expect(read({ kind: 'editTask', task: 'm', due: null, important: true })).toEqual({ kind: 'editTask', task: 'm', due: null, important: true })
    expect(read({ kind: 'moveTask', task: 'm', list: 'tasks' })).toEqual({ kind: 'moveTask', task: 'm', list: 'tasks' })
    expect(read({ kind: 'deleteTask', task: 'm' })).toEqual({ kind: 'deleteTask', task: 'm' })
    expect(read({ kind: 'addList', name: 'Garden' })).toEqual({ kind: 'addList', name: 'Garden' })
    expect(read({ kind: 'renameList', list: 'shop', name: 'Shops' })).toEqual({ kind: 'renameList', list: 'shop', name: 'Shops' })
    expect(read({ kind: 'deleteList', list: 'shop' })).toEqual({ kind: 'deleteList', list: 'shop' })
    expect(read({ kind: 'mergeLists', from: 'shop', into: 'tasks' })).toEqual({ kind: 'mergeLists', from: 'shop', into: 'tasks' })
    expect(read({ kind: 'mergeTasks', tasks: ['m'], into: 'b' })).toEqual({ kind: 'mergeTasks', tasks: ['m'], into: 'b' })
    expect(read({ kind: 'orderLists', lists: ['shop', 'tasks', 'away'] })).toEqual({ kind: 'orderLists', lists: ['shop', 'tasks', 'away'] })
    expect(read({ kind: 'editTask', task: 'm', notes: 'N', size: 'M', done: true, priority: 'nope' })).toEqual({ kind: 'editTask', task: 'm', notes: 'N', size: 'M', done: true })
    expect(read({ kind: 'setListArea', list: 'shop', area: 'home' })).toEqual({ kind: 'setListArea', list: 'shop', area: 'home' })
    expect(read({ kind: 'setListArea', list: 'away', area: null })).toEqual({ kind: 'setListArea', list: 'away', area: null })
  })
  it('propose: a change to a setting, a task layout or a saved search is read as a proposal, checked as one', () => {
    // "Allow Gemini to alter settings"
    expect(read({ kind: 'propose', change: { kind: 'setting', setting: 'extras', value: true, extra: 1 }, why: ' You asked. ', more: 2 }))
      .toEqual({ kind: 'propose', change: { kind: 'setting', setting: 'extras', value: true }, why: 'You asked.' })
    expect(read({ kind: 'propose', change: { kind: 'layout', name: 'Bugs', fields: ['notes'] } })).toEqual({ kind: 'propose', change: { kind: 'layout', name: 'Bugs', fields: ['notes'] }, why: '' })
    expect(read({ kind: 'propose', change: { kind: 'setting', setting: 'extras', value: 'yes' } })).toBeNull()
    expect(read({ kind: 'propose', change: { kind: 'layout', name: '', fields: [] } })).toBeNull()
    expect(read({ kind: 'propose', change: { kind: 'layout', name: 'X', fields: [], layoutId: 'missing' } })).toBeNull()
    expect(read({ kind: 'propose' })).toBeNull()
  })
  it('invalid: anything that does not fit the data is null', () => {
    const bad: Record<string, unknown>[] = [
      {}, { kind: 'explode' }, { kind: 'addTask', list: 'gone', title: 'Eggs' }, { kind: 'addTask', list: 'shop', title: ' ' },
      { kind: 'editTask', task: 'm' }, { kind: 'editTask', task: 'x', important: true }, { kind: 'moveTask', task: 'm', list: 'shop' },
      { kind: 'deleteTask', task: 'x' }, { kind: 'addList', name: '' }, { kind: 'renameList', list: 'shop' }, { kind: 'deleteList', list: 'gone' },
      { kind: 'mergeLists', from: 'shop', into: 'shop' }, { kind: 'mergeTasks', tasks: ['b'], into: 'b' }, { kind: 'mergeTasks', tasks: [], into: 'b' },
      { kind: 'orderLists', lists: ['shop'] },
      { kind: 'editTask', task: 'm', priority: 'nope' },
      { kind: 'setListArea', list: 'shop', area: 'gone' }, { kind: 'setListArea', list: 'shop', area: null },
      { kind: 'setListArea', list: 'away', area: 'home' }, { kind: 'setListArea', list: 'gone', area: null }, { kind: 'setListArea', list: 'shop' },
    ]
    for (const obj of bad) expect(read(obj), JSON.stringify(obj)).toBeNull()
  })
})
