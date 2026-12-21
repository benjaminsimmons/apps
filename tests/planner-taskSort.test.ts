import { describe, expect, it } from 'vitest'
import { LIST_SORTS, groupTasks, listSorts, pickTasks, plannedShows, showPlanned, sortTasks, type PickShow, type PlannedShow } from '../src/planner/taskSort.ts'
import type { CustomField, FocusPlan, Task } from '../src/planner/types.ts'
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
  it('sort-more: Priority, Focus plan and each custom field sort with tasks that have no value last, also when reversed', () => {
    const plan = (id: string, start: string, name: string): FocusPlan => ({ id, name, goal: '', start, end: '2027-12-31', finished: false, updatedAt: '2026-01-01T00:00:00.000Z' })
    const plans = [plan('late', '2027-03-01', 'Spring'), plan('early', '2027-01-01', 'Summer'), { ...plan('gone', '2026-01-01', 'Old'), deleted: true }]
    const field = (id: string, type: CustomField['type'], options?: string[]): CustomField => ({ id, name: id, type, options, updatedAt: '2026-01-01T00:00:00.000Z' })
    const fields = [field('txt', 'text'), field('num', 'number'), field('day', 'date'), field('pick', 'choice', ['Low', 'Mid', 'Top']), field('ok', 'check')]
    const tasks = [
      sampleTask('a', 'tasks', { priority: 'low', focusId: 'late', custom: { txt: 'pear', num: 10, day: '2027-02-01', pick: 'Top', ok: true } }),
      sampleTask('b', 'tasks', { priority: '', focusId: null, custom: { txt: '', ok: false } }),
      sampleTask('c', 'tasks', { priority: 'high', focusId: 'early', custom: { txt: 'Apple', num: 9, day: '2027-01-15', pick: 'Low' } }),
      sampleTask('d', 'tasks', { priority: 'medium', focusId: 'gone', custom: { num: -2, pick: 'Removed option' } }),
    ]
    const by = (sort: Parameters<typeof sortTasks>[1], reverse = false) => ids(sortTasks(tasks, sort, { reverse, fields, plans }))
    expect([by('priority'), by('priority', true)]).toEqual(['cdab', 'adcb'])
    expect([by('focus'), by('focus', true)]).toEqual(['cabd', 'acbd'])
    expect([by('custom:txt'), by('custom:txt', true)]).toEqual(['cabd', 'acbd'])
    expect([by('custom:num'), by('custom:num', true)]).toEqual(['dcab', 'acdb'])
    expect([by('custom:day'), by('custom:day', true)]).toEqual(['cabd', 'acbd'])
    expect([by('custom:pick'), by('custom:pick', true)]).toEqual(['cadb', 'dacb'])
    expect([by('custom:ok'), by('custom:ok', true)]).toEqual(['abcd', 'abcd'])
    expect([by('due', true), by('title', true), by('added', true)]).toEqual(['abcd', 'dcba', 'abcd'])
    expect(by('custom:missing')).toBe('abcd')
  })
  it('list-sorts: the Sort by choices, with Priority and Focus plan only with the planning extras, then each custom field that can be sorted', () => {
    const fields: CustomField[] = [
      { id: 'n', name: 'Cost', type: 'number', updatedAt: '2026-01-01T00:00:00.000Z' },
      { id: 'w', name: 'Site', type: 'link', updatedAt: '2026-01-01T00:00:00.000Z' },
      { id: 'f', name: 'Files', type: 'attachment', updatedAt: '2026-01-01T00:00:00.000Z' },
      { id: 'c', name: 'Shop', type: 'choice', options: ['A'], updatedAt: '2026-01-01T00:00:00.000Z' },
    ]
    expect(listSorts([], false)).toEqual(LIST_SORTS)
    expect(listSorts(fields, true)).toEqual([...LIST_SORTS, ['priority', 'Priority'], ['focus', 'Focus plan'], ['custom:n', 'Cost'], ['custom:c', 'Shop']])
    expect(listSorts(fields, false).map(([v]) => v)).toEqual(['due', 'importance', 'title', 'added', 'custom:n', 'custom:c'])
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
