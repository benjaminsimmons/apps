import { describe, expect, it } from 'vitest'
import { workActions } from '../src/planner/workActions.ts'
import type { Change } from '../src/planner/usePlanner.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const NOW = new Date('2027-03-06T09:00:00.000Z')
function runner(start: PlannerData) {
  let data = start
  return { get: () => data, run: (c: Change) => { try { data = c(data, NOW); return true } catch { return false } } }
}

describe('planner work actions', () => {
  it('submit: submitDocument adds the document as the next round and says whether it did', () => {
    const r = runner(sampleData([sampleTask('a', 'tasks')]))
    const a = workActions(r.run)
    expect(a.submitDocument('a', 'plan', 'The plan', 'claude')).toBe(true)
    expect(a.submitDocument('a', 'plan', 'The plan, corrected', 'claude')).toBe(true)
    expect(r.get().tasks[0].work!.documents.map((d) => [d.round, d.body])).toEqual([[1, 'The plan'], [2, 'The plan, corrected']])
    expect(a.submitDocument('a', 'plan', ' ', 'claude')).toBe(false)
  })
})
