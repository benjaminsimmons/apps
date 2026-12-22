import { describe, expect, it } from 'vitest'
import { agentsOf, buildsStopped, claudeLow, claudeTokensThisMonth, DEFAULT_ROLES, ladderInUse, readAgents, setAgents } from '../src/planner/agentSettings.ts'
import { mergeSettings } from '../src/planner/viewSettings.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { reviewedTask, step, work } from './planner-work-fixtures.ts'

const NOW = new Date('2027-03-06T09:00:00.000Z')

describe('planner agent settings ("Planner: an Agents page with who does each role, and a Claude running low switch")', () => {
  it('defaults: with nothing set, each role has the runner\'s ladder, nothing is paused and the waiting limit is five', () => {
    expect(agentsOf(sampleData([]))).toEqual({ roles: DEFAULT_ROLES, claudeRunningLow: false, paused: false, waitingLimit: 5 })
    expect(readAgents({ roles: { build: ['', 7, 'claude', 'claude'] }, waitingLimit: 0, claudeMonthlyCap: -1 }).roles.build).toEqual(['claude'])
    expect(readAgents({ roles: { build: [] }, waitingLimit: 2.5 })).toMatchObject({ roles: { build: DEFAULT_ROLES.build }, waitingLimit: 5 })
  })
  it('change-agent: changing who does a role is a setting, stamped so it wins a merge, and it survives a save and load', () => {
    const d = setAgents(sampleData([]), { roles: { build: ['claude', 'qwen'] } as never }, NOW)
    expect([agentsOf(d).roles.build, agentsOf(d).roles.test, d.settings.changed?.agents]).toEqual([['claude', 'qwen'], DEFAULT_ROLES.test, NOW.toISOString()])
    expect(agentsOf(parseJson(exportJson(d)))).toEqual(agentsOf(d))
    expect(agentsOf({ ...d, settings: mergeSettings(sampleData([]).settings, d.settings) }).roles.build).toEqual(['claude', 'qwen'])
    const later = setAgents(d, { paused: true }, new Date('2027-03-06T08:00:00.000Z'))
    expect(later.settings.changed?.agents).toBe('2027-03-06T09:00:00.001Z')
    expect(() => setAgents(d, { roles: { fix: [] } as never }, NOW)).toThrow('Choose at least one agent for each role.')
    expect(() => setAgents(d, { waitingLimit: 0 }, NOW)).toThrow('The waiting limit is a whole number from 1 to 99.')
  })
  it('running-low: with Claude running low, fixing and card writing go to Gemini first; the other roles stay as set', () => {
    const d = setAgents(sampleData([]), { claudeRunningLow: true }, NOW)
    expect([ladderInUse(d, 'fix', NOW), ladderInUse(d, 'cards', NOW), ladderInUse(d, 'build', NOW)]).toEqual([['gemini', 'claude'], ['gemini', 'claude'], ['qwen', 'claude']])
    expect(ladderInUse(sampleData([]), 'fix', NOW)).toEqual(['claude', 'gemini'])
  })
  it('monthly-cap: Claude counts as running low once this month\'s Claude tokens reach the cap; a blank cap is none', () => {
    // A task begun last month counts only this month's steps, by the tokens each step spent, never its whole cost.
    const t = { ...sampleTask('c', 'tasks'), work: work({ steps: [step('build', 'claude', 'passed', { at: '2027-02-27T10:00:00.000Z', claudeTokens: 40000 }),
      step('fix', 'claude', 'passed', { at: '2027-03-02T10:00:00.000Z', claudeTokens: 9000 })], cost: { claudeTokens: 49000, geminiTokens: 0, qwenMinutes: 0 } }) }
    const old = { ...sampleTask('o', 'tasks'), work: work({ steps: [step('fix', 'claude', 'passed', { at: '2027-02-02T10:00:00.000Z', claudeTokens: 50000 })], cost: { claudeTokens: 50000, geminiTokens: 0, qwenMinutes: 0 } }) }
    const d = sampleData([t, old])
    expect(claudeTokensThisMonth(d, NOW)).toBe(9000)
    expect(claudeLow(setAgents(d, { claudeMonthlyCap: 9000 }, NOW), NOW)).toBe(true)
    expect(claudeLow(setAgents(d, { claudeMonthlyCap: 10000 }, NOW), NOW)).toBe(false)
    const none = setAgents(setAgents(d, { claudeMonthlyCap: 9000 }, NOW), { claudeMonthlyCap: undefined }, NOW)
    expect([agentsOf(none).claudeMonthlyCap, claudeLow(none, NOW)]).toEqual([undefined, false])
  })
  it('stopped: Pause stops all new work, and no new build starts while the waiting limit of items wait on Ben', () => {
    const one = sampleData([reviewedTask()])
    expect(buildsStopped(one)).toBe('')
    expect(buildsStopped(setAgents(one, { paused: true }, NOW))).toBe('Paused: no new work starts until you press Resume.')
    expect(buildsStopped(setAgents(one, { waitingLimit: 1 }, NOW))).toBe('No new build starts: 1 items wait on you, and the limit is 1.')
  })
})
