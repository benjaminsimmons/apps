import { describe, expect, it } from 'vitest'
import { readBulkAction } from '../src/planner/bulkReadOne.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const data = sampleData([sampleTask('m', 'shop'), sampleTask('b', 'shop'), sampleTask('x', 'shop', { deleted: true })])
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
    expect(read({ kind: 'orderLists', lists: ['shop', 'tasks'] })).toEqual({ kind: 'orderLists', lists: ['shop', 'tasks'] })
  })
  it('invalid: anything that does not fit the data is null', () => {
    const bad: Record<string, unknown>[] = [
      {}, { kind: 'explode' }, { kind: 'addTask', list: 'gone', title: 'Eggs' }, { kind: 'addTask', list: 'shop', title: ' ' },
      { kind: 'editTask', task: 'm' }, { kind: 'editTask', task: 'x', important: true }, { kind: 'moveTask', task: 'm', list: 'shop' },
      { kind: 'deleteTask', task: 'x' }, { kind: 'addList', name: '' }, { kind: 'renameList', list: 'shop' }, { kind: 'deleteList', list: 'gone' },
      { kind: 'mergeLists', from: 'shop', into: 'shop' }, { kind: 'mergeTasks', tasks: ['b'], into: 'b' }, { kind: 'mergeTasks', tasks: [], into: 'b' },
      { kind: 'orderLists', lists: ['shop'] },
    ]
    for (const obj of bad) expect(read(obj), JSON.stringify(obj)).toBeNull()
  })
})
