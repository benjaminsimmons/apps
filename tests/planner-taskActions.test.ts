import { describe, expect, it } from 'vitest'
import { taskActions } from '../src/planner/taskActions.ts'
import { actionRun } from './planner-action-run.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const NOW = new Date(2027, 2, 2, 9, 30)
const make = () => {
  const r = actionRun(sampleData([sampleTask('m', 'shop'), sampleTask('b', 'shop')]), NOW)
  return { h: r.h, a: taskActions(r.run, r.newId) }
}

describe('planner taskActions', () => {
  it('add: each page gives a new task what that page shows', () => {
    const { h, a } = make()
    a.addTask('list', 'shop', 'Eggs', 'weekly')
    a.addTask('my-day', null, 'Run')
    a.addTask('important', null, 'Tax')
    expect(h.data.tasks.slice(2).map((t) => [t.title, t.listId, t.due, t.important, t.repeat])).toEqual([
      ['Eggs', 'shop', null, false, 'weekly'], ['Run', 'tasks', '2027-03-02', false, 'none'], ['Tax', 'tasks', null, true, 'none'],
    ])
    expect(a.addTask('list', 'shop', ' ')).toBe(false)
  })
  it('steps: several steps are added in one change', () => {
    const { h, a } = make()
    expect(a.addSteps('m', ['One', 'Two'])).toBe(true)
    expect(h.replaced).toEqual([false])
    expect(h.data.tasks[0].steps.map((s) => s.title)).toEqual(['One', 'Two'])
  })
  it('several: many tasks change as one change', () => {
    const { h, a } = make()
    a.moveTasks(['m', 'b'], 'tasks')
    a.completeTasks(['m', 'b'])
    a.deleteTasks(['b'])
    expect(h.replaced).toHaveLength(3)
    expect(h.data.tasks.map((t) => [t.listId, t.done, t.deleted === true])).toEqual([['tasks', true, false], ['tasks', true, true]])
  })
})
