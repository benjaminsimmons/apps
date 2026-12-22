import { describe, expect, it } from 'vitest'
import { waitingActions } from '../src/planner/waitingActions.ts'
import type { Change } from '../src/planner/usePlanner.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

describe('planner waiting actions', () => {
  it('waiting: Approve and Ask for changes each run one change on the task', () => {
    let data: PlannerData = sampleData([sampleTask('a', 'shop', { waiting: 'plan' }), sampleTask('b', 'shop', { waiting: 'build', notes: 'Pine' })])
    const run = (change: Change) => { data = change(data, new Date('2027-03-05T10:00:00')); return true }
    const a = waitingActions(run)
    expect(a.approve('a')).toBe(true)
    expect(a.askForChanges('b', 'Use cedar')).toBe(true)
    expect([data.tasks[0].waiting, data.tasks[1].waiting, data.tasks[1].notes]).toEqual([undefined, undefined, 'Pine\n2027-03-05: Changes asked for: Use cedar'])
  })
})
