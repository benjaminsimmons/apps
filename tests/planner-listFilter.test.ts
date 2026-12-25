import { describe, expect, it } from 'vitest'
import { filterChoices, filterTasks, isFiltered, readFilters, NO_FILTER } from '../src/planner/listFilter.ts'
import { sampleTask } from './planner-fixtures.ts'

const today = '2027-03-05'
const tasks = [
  sampleTask('a', 'l', { title: 'No plan, high, overdue', priority: 'high', due: '2027-03-01' }),
  sampleTask('b', 'l', { title: 'Plan p, low, today', priority: 'low', due: '2027-03-05', focusId: 'p' }),
  sampleTask('c', 'l', { title: 'Gone plan, none, no date', focusId: 'gone' }),
  sampleTask('d', 'l', { title: 'Done overdue', due: '2027-03-01', done: true }),
]
const ids = (f: Partial<typeof NO_FILTER>) => filterTasks(tasks, { ...NO_FILTER, ...f }, today, ['p']).map((t) => t.id)

describe('planner list filters', () => {
  it('none: no filter shows every task', () => {
    expect(ids({})).toEqual(['a', 'b', 'c', 'd'])
    expect(isFiltered(NO_FILTER)).toBe(false)
  })
  it('plan: no Focus plan includes a plan that no longer exists; a plan shows only its tasks', () => {
    expect(ids({ plan: 'none' })).toEqual(['a', 'c', 'd'])
    expect(ids({ plan: 'p' })).toEqual(['b'])
    expect(isFiltered({ ...NO_FILTER, plan: 'none' })).toBe(true)
  })
  it('priority: each priority, and none', () => {
    expect(ids({ priority: 'high' })).toEqual(['a'])
    expect(ids({ priority: 'none' })).toEqual(['c', 'd'])
  })
  it('due: none, overdue (open tasks only), today and set', () => {
    expect(ids({ due: 'none' })).toEqual(['c'])
    expect(ids({ due: 'overdue' })).toEqual(['a'])
    expect(ids({ due: 'today' })).toEqual(['b'])
    expect(ids({ due: 'set' })).toEqual(['a', 'b', 'd'])
  })
  it('and: filters combine', () => {
    expect(ids({ plan: 'none', due: 'set' })).toEqual(['a', 'd'])
  })
  it('choices: each filter offers only what the list tasks have, plus the choice already made', () => {
    const plan = (id: string) => ({ id, name: 'Plan ' + id, goal: '', start: today, end: today, finished: false, updatedAt: '2027-01-01T00:00:00.000Z' })
    const plans = [plan('q'), plan('p'), plan('unused')]
    expect(filterChoices(tasks, plans, NO_FILTER, today)).toEqual({
      plans: [plans[1]], noPlan: true, priorities: ['high', 'low', 'none'], dues: ['none', 'overdue', 'today', 'set'],
    })
    const one = [sampleTask('x', 'l', { priority: 'medium', focusId: 'p' })]
    expect(filterChoices(one, plans, NO_FILTER, today)).toEqual({ plans: [plans[1]], noPlan: false, priorities: ['medium'], dues: ['none'] })
    expect(filterChoices(one, plans, { plan: 'unused', priority: 'high', due: 'today' }, today))
      .toEqual({ plans: [plans[1], plans[2]], noPlan: false, priorities: ['high', 'medium'], dues: ['none', 'today'] })
    expect(filterChoices(one, plans, { ...NO_FILTER, plan: 'none' }, today).noPlan).toBe(true)
  })
  it('stored: unreadable or unknown choices count as no filter', () => {
    expect(readFilters('not json')).toEqual({})
    expect(readFilters(JSON.stringify({ l: { plan: 5, priority: 'urgent', due: 'set' }, m: 'x' }))).toEqual({ l: { ...NO_FILTER, due: 'set' } })
  })
})
