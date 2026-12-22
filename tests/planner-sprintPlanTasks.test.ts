import { describe, expect, it } from 'vitest'
import { sprintPlans } from '../src/planner/sprintPlanTasks.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const at = '2027-03-01T00:00:00.000Z'

describe('sprintPlanTasks', () => {
  it('open-plans-tasks: each open plan, earliest start first, with its open tasks; finished plans and done or deleted tasks left out', () => {
    // "Have a sprint planning mode"
    const d = sampleData([
      sampleTask('a', 'tasks', { focusId: 'p2', title: 'Wash' }),
      sampleTask('b', 'tasks', { focusId: 'p2', done: true }),
      sampleTask('c', 'tasks', { focusId: 'p2', deleted: true }),
      sampleTask('d', 'tasks', { focusId: 'p1', title: 'Dust' }),
      sampleTask('e', 'tasks', { focusId: 'p3' }),
      sampleTask('f', 'tasks'),
    ])
    d.plans = [
      { id: 'p2', name: 'Later', goal: '', start: '2027-04-01', end: '2027-04-30', finished: false, updatedAt: at },
      { id: 'p1', name: 'Sooner', goal: '', start: '2027-03-01', end: '2027-03-31', finished: false, updatedAt: at },
      { id: 'p3', name: 'Done', goal: '', start: '2027-01-01', end: '2027-01-31', finished: true, updatedAt: at },
    ]
    expect(sprintPlans(d).map((s) => [s.plan.name, s.tasks.map((t) => t.id)])).toEqual([['Sooner', ['d']], ['Later', ['a']]])
  })
})
