import { describe, expect, it } from 'vitest'
import { currentPlan, daysLeft, openPlans, planProgress, runningPlans } from '../src/planner/planViews.ts'
import { T1, sampleData, sampleTask } from './planner-fixtures.ts'

const plan = (id: string, start: string, finished = false) => ({ id, name: id, goal: '', start, end: '2027-03-14', finished, updatedAt: T1.toISOString() })
const data = () => ({
  ...sampleData([sampleTask('a', 'tasks', { focusId: 'now' }), sampleTask('b', 'tasks', { focusId: 'now', done: true }), sampleTask('c', 'tasks', { focusId: 'now', deleted: true })]),
  plans: [plan('later', '2027-04-01'), plan('now', '2027-03-01'), plan('done', '2027-01-01', true)],
})

describe('planner planViews', () => {
  it('which', () => {
    expect(openPlans(data()).map((p) => p.id)).toEqual(['now', 'later'])
    expect(runningPlans(data(), '2027-03-02').map((p) => p.id)).toEqual(['now'])
    expect(currentPlan(data(), '2027-03-02')?.id).toBe('now')
    expect(currentPlan(data(), '2027-02-01')?.id).toBe('later')
    expect(currentPlan(sampleData(), '2027-03-02')).toBeNull()
  })
  it('progress', () => {
    expect(planProgress(data(), 'now')).toEqual({ done: 1, total: 2 })
    expect(daysLeft(data().plans[1], '2027-03-02')).toContain('12')
  })
})
