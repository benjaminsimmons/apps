import { describe, expect, it } from 'vitest'
import { orderImportant, orderTasks } from '../src/planner/taskOrder.ts'
import type { Task } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const now = new Date('2027-01-02T03:04:05.000Z')
const data = () => sampleData([
  sampleTask('a', 'tasks', { rank: 1 }), sampleTask('b', 'tasks', { rank: 2 }), sampleTask('c', 'tasks', { rank: 3 }),
  sampleTask('d', 'tasks', { done: true }), sampleTask('x', 'other'),
])
const rank = (tasks: Task[], id: string) => tasks.find((t) => t.id === id)?.rank

describe('orderTasks', () => {
  it('order', () => {
    const before = data()
    const out = orderTasks(before, 'tasks', ['c', 'a', 'b'], now)
    expect(['c', 'a', 'b'].map((id) => rank(out.tasks, id))).toEqual([1, 2, 3])
    expect(out.tasks.find((t: Task) => t.id === 'd')).toBe(before.tasks.find((t) => t.id === 'd'))
    expect(out.tasks.find((t: Task) => t.id === 'x')).toBe(before.tasks.find((t) => t.id === 'x'))
  })
  it('only-changed', () => {
    const before = data()
    const out = orderTasks(before, 'tasks', ['a', 'c', 'b'], now)
    expect(out.tasks.find((t: Task) => t.id === 'a')).toBe(before.tasks.find((t) => t.id === 'a'))
    expect(out.tasks.find((t: Task) => t.id === 'c')?.updatedAt).toBe(now.toISOString())
  })
  it('checked', () => {
    const before = data()
    for (const ids of [['a', 'b'], ['a', 'b', 'c', 'c'], ['a', 'b', 'c', 'd'], ['a', 'b', 'x']]) {
      expect(() => orderTasks(before, 'tasks', ids, now)).toThrow('Name each open task in the list once.')
    }
  })
  it('pure', () => {
    const before = data()
    const copy = JSON.parse(JSON.stringify(before))
    const out = orderTasks(before, 'tasks', ['b', 'a', 'c'], now)
    expect(before).toEqual(copy)
    expect(out).not.toBe(before)
  })
  it('important', () => {
    const d = sampleData([sampleTask('a', 'tasks', { important: true, rank: 1 }), sampleTask('b', 'shop', { important: true }), sampleTask('c', 'tasks')])
    const out = orderImportant(d, ['b', 'a'], now)
    expect(out.tasks.map((t: Task) => [t.id, t.importantRank, t.rank])).toEqual([['a', 2, 1], ['b', 1, undefined], ['c', undefined, undefined]])
    expect(() => orderImportant(d, ['a'], now)).toThrow('Name each important task once.')
  })
})
