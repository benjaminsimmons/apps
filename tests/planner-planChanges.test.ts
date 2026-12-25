import { describe, expect, it } from 'vitest'
import { addPlan, finishPlan, MAX_GOAL, reopenPlan, setPlanDates, setPlanDetails } from '../src/planner/planChanges.ts'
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
  it('carried ("Planner: a sprint review page for a Focus plan"): finishing notes the tasks still open, keeps an earlier note without repeats, and writes [] when none were open', () => {
    const once = finishPlan(planned(), 'p', T1)
    expect(once.plans[0].carried).toEqual(['a'])
    const reopened = reopenPlan(once, 'p', T1)
    expect(reopened.plans[0].carried).toEqual(['a'])
    const more = {
      ...reopened,
      tasks: [
        ...reopened.tasks.map((t) => (t.id === 'a' ? { ...t, focusId: 'p' } : t)),
        sampleTask('c', 'tasks', { focusId: 'p' }),
        sampleTask('x', 'tasks', { focusId: 'p', deleted: true }),
      ],
    }
    expect(finishPlan(more, 'p', T1).plans[0].carried).toEqual(['a', 'c'])
    const none = addPlan(sampleData([sampleTask('b', 'tasks', { focusId: 'q', done: true })]), 'Calm', '', '2027-03-01', '2027-03-14', 'q', T1)
    expect(finishPlan(none, 'q', T1).plans[0].carried).toEqual([])
    expect(planned().plans[0].carried).toBeUndefined()
  })
  it('dates', () => {
    expect(setPlanDates(planned(), 'p', '2027-04-01', '2027-04-09', T1).plans[0]).toMatchObject({ start: '2027-04-01', end: '2027-04-09' })
    expect(() => setPlanDates(planned(), 'p', '2027-04-09', '2027-04-01', T1)).toThrow()
  })
  it('details: rename and change the goal, with the same checks as a new plan', () => {
    const d = setPlanDetails(planned(), 'p', ' Summer ', ' Paint ', T1)
    expect(d.plans[0]).toMatchObject({ name: 'Summer', goal: 'Paint', start: '2027-03-01', updatedAt: T1.toISOString() })
    expect(setPlanDetails(planned(), 'p', 'spring', '', T1).plans[0]).toMatchObject({ name: 'spring', goal: '' })
    const two = addPlan(planned(), 'Autumn', '', '2027-04-01', '2027-04-02', 'q', T1)
    expect(() => setPlanDetails(two, 'p', 'autumn', '', T1)).toThrow('already')
    expect(() => setPlanDetails(planned(), 'p', ' ', '', T1)).toThrow('Give the Focus plan a name.')
    expect(() => setPlanDetails(planned(), 'p', 'X', 'g'.repeat(MAX_GOAL + 1), T1)).toThrow('Goals can be at most 300 characters.')
    expect(setPlanDetails(planned(), 'missing', 'X', '', T1)).toEqual(planned())
  })
  it('reopen: a finished plan is open again and keeps the tasks it still has', () => {
    const d = reopenPlan(finishPlan(planned(), 'p', T1), 'p', T1)
    expect(d.plans[0]).toMatchObject({ finished: false, updatedAt: T1.toISOString() })
    expect(d.tasks.map((t) => t.focusId)).toEqual([null, 'p'])
    expect(reopenPlan(planned(), 'missing', T1)).toEqual(planned())
  })
  it('never-mutates', () => {
    const d = planned()
    const before = JSON.stringify(d)
    finishPlan(d, 'p', T1)
    reopenPlan(d, 'p', T1)
    expect(JSON.stringify(d)).toBe(before)
  })
})
