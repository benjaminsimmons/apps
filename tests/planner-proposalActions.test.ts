import { describe, expect, it } from 'vitest'
import { proposalActions } from '../src/planner/proposalActions.ts'
import { liveProposals } from '../src/planner/proposals.ts'
import { PlannerError } from '../src/planner/lists.ts'
import type { PlannerData } from '../src/planner/types.ts'
import type { Change } from '../src/planner/usePlanner.ts'
import { sampleData } from './planner-fixtures.ts'

const NOW = new Date('2027-01-04T09:00:00.000Z')

function harness() {
  const h = { data: sampleData() as PlannerData, calls: 0, message: '' }
  let n = 0
  const run = (change: Change): boolean => {
    h.calls += 1
    try {
      h.data = change(h.data, NOW)
      return true
    } catch (e) {
      if (e instanceof PlannerError) { h.message = e.message; return false }
      throw e
    }
  }
  return { h, a: proposalActions(run, () => `id${++n}`) }
}

describe('proposalActions', () => {
  it('one-run: propose, accept and dismiss each run one change', () => {
    const { h, a } = harness()
    expect(a.propose({ kind: 'setting', setting: 'extras', value: true }, 'Why')).toBe(true)
    expect(a.propose({ kind: 'layout', name: 'Bug', fields: ['notes'] }, '')).toBe(true)
    expect(h.calls).toBe(2)
    expect(liveProposals(h.data).map((p) => p.id)).toEqual(['id1', 'id2'])
    expect(h.data.settings.extras).toBe(false)
    expect(a.acceptProposal('id1')).toBe(true)
    expect(h.data.settings.extras).toBe(true)
    expect(a.dismissProposal('id2')).toBe(true)
    expect(h.calls).toBe(4)
    expect(liveProposals(h.data)).toEqual([])
    expect(h.data.settings.layouts ?? []).toEqual([])
  })

  it('refused: a proposal that could not be made returns false with the reason', () => {
    const { h, a } = harness()
    expect(a.propose({ kind: 'layout', name: ' ', fields: [] }, '')).toBe(false)
    expect(h.message).toBe('Give the layout a name.')
  })
})
