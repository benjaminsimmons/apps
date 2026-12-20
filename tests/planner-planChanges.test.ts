import { describe, expect, it } from 'vitest'
import { addPlan, finishPlan, MAX_GOAL, setPlanDates } from '../src/planner/planChanges.ts'
import { T1, sampleData, sampleTask } from './planner-fixtures.ts'

const planned = () => addPlan(sampleData([sampleTask('a', 'tasks', { focusId: 'p' }), sampleTask('b', 'tasks', { focusId: 'p', done: true })]), 'Spring', ' Tidy ', '2027-03-01', '2027-03-14', 'p', T1)

describe('planner planChanges', () => {
  it('add', () => {
    expect(planned().plans[0]).toMatchObject({ id: 'p', name: 'Spring', goal: 'Tidy', start: '2027-03-01', end: '2027-03-14', finished: false })
    expect(() => addPlan(sampleData(), 'X', 'g'.repeat(MAX_GOAL + 1), '2027-03-01', '2027-03-14', 'x', T1)).toThrow('Goals can be at most 300 characters.')
    expect(() => addPlan(sampleData(), 'X', '', 'soon', '2027-03-14', 'x', T1)).toThrow('Choose real start and end dates.')
  })
  it('finish: open tasks leave the plan and done ones stay', () => {
    const d = finishPlan(planned(), 'p', T1)
    expect(d.plans[0].finished).toBe(true)
    expect(d.tasks.map((t) => t.focusId)).toEqual([null, 'p'])
  })
  it('dates', () => {
    expect(setPlanDates(planned(), 'p', '2027-04-01', '2027-04-09', T1).plans[0]).toMatchObject({ start: '2027-04-01', end: '2027-04-09' })
    expect(() => setPlanDates(planned(), 'p', '2027-04-09', '2027-04-01', T1)).toThrow()
  })
})
