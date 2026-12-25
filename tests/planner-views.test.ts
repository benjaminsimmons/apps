import { describe, expect, it } from 'vitest'
import {
  activeLists, activeTasks, archivedListIds, importantTasks, listTasks, liveLists, myDayTasks, openCount, overdueTasks, plannedTasks, searchTasks, splitDone,
} from '../src/planner/views.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import type { Task } from '../src/planner/types.ts'

const ids = (ts: { id: string }[]) => ts.map((t) => t.id)
const data = () => {
  const d = sampleData([
    sampleTask('a', 'tasks', { myDay: '2027-03-02', due: '2027-03-09', important: true }),
    sampleTask('b', 'shop', { myDay: '2027-03-01', due: '2027-03-01', notes: 'Full cream MILK' }),
    sampleTask('c', 'tasks', { done: true, completedAt: '2027-03-02T10:00:00.000Z', myDay: '2027-03-02', important: true, due: '2027-03-01' }),
    sampleTask('d', 'tasks', { deleted: true, myDay: '2027-03-02', important: true, due: '2027-03-01' }),
    sampleTask('e', 'old', { due: '2027-02-01', important: true }),
    sampleTask('f', 'tasks', { due: '2027-03-01', title: 'Buy milk' }),
    sampleTask('g', 'tasks', { done: true, completedAt: '2027-03-03T10:00:00.000Z' }),
  ])
  d.lists.push({ id: 'old', name: 'Old', areaId: null, updatedAt: '2027-01-01T00:00:00.000Z', deleted: true })
  return d
}

describe('planner views', () => {
  it('archived-lists', () => {
    const d = data()
    d.settings = { ...d.settings, extras: true }
    d.areas = [{ id: 'gone', name: 'Archive', archived: true, updatedAt: '2027-01-01T00:00:00.000Z' }, { id: 'home', name: 'Home', updatedAt: '2027-01-01T00:00:00.000Z' }]
    d.lists = d.lists.map((l) => l.id === 'shop' ? { ...l, areaId: 'gone' } : l.id === 'tasks' ? { ...l, areaId: 'home' } : l)
    expect([...archivedListIds(d)]).toEqual(['shop'])
    expect(ids(activeLists(d))).toEqual(['tasks'])
    expect(ids(activeTasks(d))).not.toContain('b')
    expect(ids(myDayTasks(d, '2027-03-01'))).toEqual(['c', 'f'])
    expect(ids(searchTasks(d, 'milk'))).toEqual(['f'])
    expect(ids(overdueTasks(d, '2027-03-02'))).not.toContain('b')
    expect(ids(plannedTasks(d))).not.toContain('b')
    expect(ids(listTasks(d, 'shop'))).toEqual(['b'])
    expect(archivedListIds({ ...d, settings: { ...d.settings, extras: false } }).size).toBe(0)
    d.areas[0] = { ...d.areas[0], archived: false }
    expect(archivedListIds(d).size).toBe(0)
  })
  it('live-lists', () => {
    expect(ids(liveLists(data()))).toEqual(['tasks', 'shop'])
    const d = data()
    const extra = (id: string, rank?: number) => ({ id, name: id, areaId: null, updatedAt: '2027-01-01T00:00:00.000Z', ...(rank === undefined ? {} : { rank }) })
    d.lists = [extra('a'), extra('b', 2), extra('c', 1), extra('d'), extra('e', 2)]
    expect(ids(liveLists(d))).toEqual(['c', 'b', 'e', 'a', 'd'])
  })
  it('list-tasks', () => {
    expect(ids(listTasks(data(), 'tasks'))).toEqual(['a', 'c', 'f', 'g'])
    expect(listTasks(data(), 'old')).toEqual([])
  })
  it('my-day', () => {
    const d = sampleData([
      sampleTask('a', 'tasks', { due: '2027-03-02' }),
      sampleTask('b', 'shop', { myDay: '2027-03-02', due: '2027-03-03' }),
      sampleTask('c', 'tasks', { due: '2027-03-02', done: true }),
      sampleTask('d', 'tasks', { due: '2027-03-02', deleted: true }),
      sampleTask('e', 'tasks', { due: '2027-03-01' }),
      sampleTask('f', 'shop', { myDay: '2027-03-02' }),
    ])
    expect(ids(myDayTasks(d, '2027-03-02'))).toEqual(['a', 'c'])
  })
  it('important', () => {
    expect(ids(importantTasks(data()))).toEqual(['a'])
  })
  it('planned', () => {
    expect(ids(plannedTasks(data()))).toEqual(['b', 'f', 'a'])
  })
  it('search', () => {
    expect(ids(searchTasks(data(), '  milk '))).toEqual(['b', 'f'])
    expect(searchTasks(data(), '   ')).toEqual([])
  })
  it('split-done', () => {
    const s = splitDone(listTasks(data(), 'tasks'))
    expect(ids(s.open)).toEqual(['a', 'f'])
    expect(ids(s.done)).toEqual(['g', 'c'])
  })
  it('open-count', () => {
    expect(openCount(listTasks(data(), 'tasks'))).toBe(2)
  })
  it('overdue', () => {
    expect(ids(overdueTasks(data(), '2027-03-02'))).toEqual(['b', 'f'])
  })
  it('list-tasks by rank', () => {
    const d = sampleData([
      sampleTask('p', 'tasks'), sampleTask('q', 'tasks', { rank: 2 }), sampleTask('r', 'tasks', { rank: 1 }), sampleTask('s', 'tasks'),
    ])
    expect(listTasks(d, 'tasks').map((t) => t.id)).toEqual(['r', 'q', 'p', 's'])
  })
  it('important order', () => {
    const d = sampleData([sampleTask('a', 'tasks', { important: true }), sampleTask('b', 'tasks', { important: true, importantRank: 2 }),
      sampleTask('c', 'shop', { important: true, importantRank: 1 })])
    expect(importantTasks(d).map((t: Task) => t.id)).toEqual(['c', 'b', 'a'])
  })
})
