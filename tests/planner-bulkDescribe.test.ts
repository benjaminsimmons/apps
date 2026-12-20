import { describe, expect, it } from 'vitest'
import { describeBulk, startsTicked } from '../src/planner/bulkDescribe.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const data = sampleData([sampleTask('m', 'shop', { title: 'Milk' })])

describe('planner bulkDescribe', () => {
  it('describe', () => {
    expect(describeBulk({ kind: 'moveTask', task: 'm', list: 'tasks' }, data)).toBe('Move "Milk" to "Tasks"')
    expect(describeBulk({ kind: 'editTask', task: 'm', title: 'Oat milk', due: null, important: true }, data)).toBe('Change "Milk": rename it "Oat milk", no due date, star it')
    expect(describeBulk({ kind: 'deleteList', list: 'shop' }, data)).toBe('Delete the list "Shopping" and its 1 task')
    expect(describeBulk({ kind: 'mergeLists', from: 'tasks', into: 'shop' }, data)).toBe('Merge the empty list "Tasks" into "Shopping"')
  })
  it('ticked: nothing that deletes starts ticked', () => {
    expect(startsTicked({ kind: 'deleteTask', task: 'm' })).toBe(false)
    expect(startsTicked({ kind: 'deleteList', list: 'shop' })).toBe(false)
    expect(startsTicked({ kind: 'mergeLists', from: 'shop', into: 'tasks' })).toBe(true)
  })
})
