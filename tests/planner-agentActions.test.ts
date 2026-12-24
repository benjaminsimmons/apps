import { describe, expect, it } from 'vitest'
import { agentActions } from '../src/planner/agentActions.ts'
import { agentsOf } from '../src/planner/agentSettings.ts'
import { codingOn } from '../src/planner/codingSetting.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData } from './planner-fixtures.ts'

const NOW = new Date('2027-03-06T09:00:00.000Z')

function runner(start: PlannerData) {
  let data = start
  return { get: () => data, run: (change: (d: PlannerData, now: Date) => PlannerData) => { try { data = change(data, NOW); return true } catch { return false } } }
}

describe('planner agentActions ("Planner: an Agents page with who does each role, and a Claude running low switch")', () => {
  it('main release ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"): Approve records the time', () => {
    const r = runner(sampleData([]))
    expect(agentActions(r.run).approveMainRelease()).toBe(true)
    expect(agentsOf(r.get()).mainReleaseApprovedAt).toBe(NOW.toISOString())
  })
  it('each action changes its one setting and says whether it did', () => {
    const r = runner(sampleData([]))
    const a = agentActions(r.run)
    expect([a.setRoleAgents('build', ['claude', 'claude', 'qwen']), a.claudeRunningLow(true), a.pauseWork(true), a.waitingLimit(3), a.claudeUsageLimit(90)]).toEqual([true, true, true, true, true])
    expect(agentsOf(r.get())).toMatchObject({ roles: { build: ['claude', 'qwen'] }, claudeRunningLow: true, paused: true, waitingLimit: 3, claudeUsageLimit: 90 })
    expect([a.waitingLimit(0), a.setRoleAgents('fix', [])]).toEqual([false, false])
    a.claudeUsageLimit(null)
    expect(agentsOf(r.get()).claudeUsageLimit).toBeUndefined()
    // "Planner: allow Claude a share of its weekly limit each day": the figure counts for the day it is saved, in local time.
    expect([a.claudeDayAllowance(80), a.claudeDayAllowance(101)]).toEqual([true, false])
    expect(agentsOf(r.get()).claudeDayAllowance).toMatchObject({ percent: 80, date: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) as string })
    a.claudeDayAllowance(null)
    expect(agentsOf(r.get()).claudeDayAllowance).toBeUndefined()
  })
  it('coding ("Planner: a setting that turns on coding with AI"): codingWithAi switches Coding with AI on and off', () => {
    const r = runner(sampleData())
    const a = agentActions(r.run)
    expect(a.codingWithAi(true)).toBe(true)
    expect(codingOn(r.get())).toBe(true)
    expect(a.codingWithAi(false)).toBe(true)
    expect(codingOn(r.get())).toBe(false)
  })
})
