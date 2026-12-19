import { describe, expect, it } from 'vitest'
import { LIST_SORTS, groupTasks, pickTasks, plannedShows, showPlanned, sortTasks, type PickShow, type PlannedShow } from '../src/planner/taskSort.ts'
import type { FocusPlan, Task } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const ids = (tasks: Task[]) => tasks.map((t) => t.id).join('')
const TODAY = '2026-12-20'

describe('planner taskSort', () => {
  it('sort-tasks', () => {
    const tasks = [
      sampleTask('a', 'tasks', { title: 'task 10', due: '2027-01-05', priority: 'low', createdAt: '2026-01-01T00:00:00.000Z' }),
      sampleTask('b', 'tasks', { title: 'Task 9', important: true, createdAt: '2026-01-03T00:00:00.000Z' }),
      sampleTask('c', 'tasks', { title: 'apple', due: '2026-12-24', priority: 'high', createdAt: '2026-01-02T00:00:00.000Z' }),
      sampleTask('d', 'tasks', { title: 'Zebra', priority: 'medium', createdAt: '2026-01-02T00:00:00.000Z' }),
      sampleTask('e', 'tasks', { title: 'Bat', important: true, priority: 'high', createdAt: '2025-01-02T00:00:00.000Z' }),
    ]
    expect(ids(sortTasks(tasks, 'due'))).toBe('cabde')
    expect(ids(sortTasks(tasks, 'importance'))).toBe('ebcda')
    expect(ids(sortTasks(tasks, 'title'))).toBe('cebad')
    expect(ids(sortTasks(tasks, 'added'))).toBe('bcdae')
    expect([ids(sortTasks(tasks, null)), ids(sortTasks(tasks, undefined)), ids(tasks)]).toEqual(['abcde', 'abcde', 'abcde'])
    expect(LIST_SORTS).toEqual([['due', 'Due date'], ['importance', 'Importance'], ['title', 'Title'], ['added', 'Date added']])
  })
  it('planned-shows', () => {
    expect(plannedShows(TODAY)).toEqual([
      ['all', 'All planned'], ['overdue', 'Overdue'], ['today', 'Today (Sunday)'], ['tomorrow', 'Tomorrow (Monday)'], ['week', 'This week (20-26 Dec)'], ['later', 'Later'],
    ])
    expect(plannedShows('2026-12-28')[4][1]).toBe('This week (28 Dec - 3 Jan)')
  })
  it('show-planned', () => {
    const tasks = [
      sampleTask('o', 'tasks', { due: '2026-12-19' }), sampleTask('t', 'tasks', { due: TODAY }), sampleTask('m', 'tasks', { due: '2026-12-21' }),
      sampleTask('w', 'tasks', { due: '2026-12-26' }), sampleTask('l', 'tasks', { due: '2026-12-27' }), sampleTask('n', 'tasks'),
    ]
    const shown = (show: PlannedShow) => ids(showPlanned(tasks, show, TODAY))
    expect([shown('all'), shown('overdue'), shown('today'), shown('tomorrow'), shown('week'), shown('later')]).toEqual(['otmwl', 'o', 't', 'm', 'tmw', 'l'])
  })
  it('group-tasks', () => {
    const plan = (id: string, extra: Partial<FocusPlan> = {}): FocusPlan => ({ id, name: 'Plan ' + id, goal: '', start: TODAY, end: TODAY, finished: false, updatedAt: '2026-01-01T00:00:00.000Z', ...extra })
    const tasks = [sampleTask('a', 'shop', { focusId: 'p' }), sampleTask('b', 'tasks', { focusId: 'old' }), sampleTask('c', 'shop'), sampleTask('d', 'tasks', { focusId: 'p' })]
    const show = (by: 'list' | 'plan') => groupTasks(tasks, by, sampleData().lists, [plan('empty'), plan('p'), plan('old', { finished: true })]).map((g) => [g.id, g.name, ids(g.tasks)])
    expect(show('list')).toEqual([['tasks', 'Tasks', 'bd'], ['shop', 'Shopping', 'ac']])
    expect(show('plan')).toEqual([['p', 'Plan p', 'ad'], ['none', 'No Focus plan', 'bc']])
  })
  it('pick-tasks', () => {
    const data = sampleData([
      sampleTask('t', 'tasks', { due: TODAY }), sampleTask('x', 'tasks', { done: true }), sampleTask('l', 'tasks', { priority: 'low', due: '2026-12-27', title: 'Ring the bank' }),
      sampleTask('h', 'shop', { priority: 'high', due: '2026-12-28' }), sampleTask('o', 'shop', { due: '2026-12-01', notes: 'bank card' }), sampleTask('s', 'shop', { important: true }),
    ])
    const pick = (text: string, show: PickShow) => ids(pickTasks(data, text, show, TODAY))
    expect(pick('', 'all')).toBe('shlo')
    expect([pick('', 'starred'), pick('', 'high'), pick('', 'overdue'), pick('', 'week'), pick('', 'undated')]).toEqual(['s', 'h', 'o', 'l', 's'])
    expect([pick(' BANK ', 'all'), pick('bank', 'overdue'), pick('zzz', 'all')]).toEqual(['lo', 'o', ''])
  })
})
