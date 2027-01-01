import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { agentsOf, buildsStopped, claudeLow, dayAllowance, DEFAULT_ROLES, ladderInUse, readAgents, resetWords, setAgents, weekDay } from '../src/planner/agentSettings.ts'
import { mergeSettings } from '../src/planner/viewSettings.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { onTestTask, step, work } from './planner-work-fixtures.ts'

const NOW = new Date('2027-03-06T09:00:00.000Z')

describe('planner agent settings ("Planner: an Agents page with who does each role, and a Claude running low switch")', () => {
  it('defaults: with nothing set, each role has the runner\'s ladder, nothing is paused and the waiting limit is five', () => {
    expect(agentsOf(sampleData([]))).toEqual({ roles: DEFAULT_ROLES, claudeRunningLow: false, paused: false, waitingLimit: 5 })
    expect(readAgents({ roles: { build: ['', 7, 'claude', 'claude'] }, waitingLimit: 0 }).roles.build).toEqual(['claude'])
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
  it('running-low ("Build queue: follow Claude\'s 5-hour and weekly limits, not a monthly cap"): with Claude running low, every role Claude would take first goes to Gemini first, as the runner does it, but never build or fix; the others stay as set', () => {
    const d = setAgents(setAgents(sampleData([]), { roles: { build: ['claude', 'qwen'] } as never }, NOW), { claudeRunningLow: true }, NOW)
    expect((['fix', 'cards', 'review', 'build', 'test'] as const).map((r) => ladderInUse(d, r))).toEqual(
      [['claude'], ['gemini', 'claude'], ['gemini', 'claude'], ['qwen', 'claude'], ['gemini', 'qwen', 'claude']])
    expect(ladderInUse(setAgents(d, { roles: { fix: ['claude-cloud'] } as never }, NOW), 'fix')).toEqual(['claude-cloud'])
    expect(ladderInUse(sampleData([]), 'fix')).toEqual(['claude'])
  })
  it('can-do ("Build queue: a build or fix never goes to an agent that cannot change files"): Gemini is left out of build and fix, also in settings saved before', () => {
    const roles = readAgents({ roles: { build: ['gemini', 'claude'], fix: ['gemini'], review: ['gemini'] } }).roles
    expect([roles.build, roles.fix, roles.review]).toEqual([['claude'], ['claude'], ['gemini']])
  })
  it('usage-limit ("Build queue: follow Claude\'s 5-hour and weekly limits, not a monthly cap"): the share of Claude\'s 5-hour or weekly limit at which the runner counts Claude as running low is a whole percentage, blank for 80; no monthly cap is kept', () => {
    const d = setAgents(sampleData([]), { claudeUsageLimit: 90 }, NOW)
    expect(agentsOf(d).claudeUsageLimit).toBe(90)
    expect(agentsOf(parseJson(exportJson(d))).claudeUsageLimit).toBe(90)
    for (const bad of [0, 101, 2.5]) expect(() => setAgents(d, { claudeUsageLimit: bad }, NOW)).toThrow('The usage limit is a whole percentage from 1 to 100, or blank for 80.')
    expect(agentsOf(setAgents(d, { claudeUsageLimit: undefined }, NOW)).claudeUsageLimit).toBeUndefined()
    expect(readAgents({ claudeUsageLimit: 150, claudeMonthlyCap: 9000 })).toEqual(readAgents({}))
    // Planner cannot see Claude's use, which only the runner reads; Claude counts as running low here only when switched on.
    const spent = { ...sampleTask('c', 'tasks'), work: work({ steps: [step('fix', 'claude', 'passed', { at: '2027-03-02T10:00:00.000Z', claudeTokens: 9_000_000 })] }) }
    expect([claudeLow(sampleData([spent])), claudeLow(setAgents(sampleData([spent]), { claudeRunningLow: true }, NOW))]).toEqual([false, true])
  })
  it('stopped: Pause stops all new work, and no new build starts while the waiting limit of items wait on Ben', () => {
    const one = sampleData([onTestTask()])
    expect(buildsStopped(one)).toBe('')
    expect(buildsStopped(setAgents(one, { paused: true }, NOW))).toBe('Paused: no new work starts until you press Resume.')
    expect(buildsStopped(setAgents(one, { waitingLimit: 1 }, NOW))).toBe('No new build starts: 1 items wait on you, and the limit is 1.')
  })
  it('day-allowance ("Planner: allow Claude a share of its weekly limit each day"): the day of the week times 14%, counted from the weekly reset on Wednesday, or Ben\'s figure for today, as the runner\'s shared cases say', () => {
    const { cases } = JSON.parse(readFileSync('spec/fixtures/day-allowance-cases.json', 'utf8')) as { cases: { now: string, set: { date: string, percent: number } | null, day: number, expect: number }[] }
    for (const c of cases) {
      const data = c.set === null ? sampleData([]) : setAgents(sampleData([]), { claudeDayAllowance: c.set }, NOW)
      expect([c, weekDay(new Date(c.now)), dayAllowance(data, new Date(c.now)).percent]).toEqual([c, c.day, c.expect])
    }
    // From midnight on a Wednesday to the reset the runner counts day 7; the page used to say day 1.
    const reset = new Date('2027-01-06T05:00:00Z')
    expect([weekDay(new Date(reset.getTime() - 1)), weekDay(reset), resetWords(reset)]).toEqual([7, 1, resetWords(new Date('2027-01-12T05:00:00Z'))])
    expect(resetWords(reset)).toMatch(/^(Tues|Wednes)day at \d{1,2}(:\d\d)? [ap]m$/)
    const friday = new Date('2026-12-25T02:00:00Z')
    expect(dayAllowance(sampleData([]), friday)).toEqual({ percent: 42, day: 3, set: false })
    const set = setAgents(sampleData([]), { claudeDayAllowance: { date: '2026-12-25', percent: 80 } }, NOW)
    expect(dayAllowance(set, friday)).toEqual({ percent: 80, day: 3, set: true })
    expect(agentsOf(parseJson(exportJson(set))).claudeDayAllowance).toEqual({ date: '2026-12-25', percent: 80 })
    expect(readAgents({ claudeDayAllowance: { date: 'soon', percent: 500 } }).claudeDayAllowance).toBeUndefined()
    expect(() => setAgents(sampleData([]), { claudeDayAllowance: { date: '2026-12-25', percent: 0 } }, NOW)).toThrow()
    expect(agentsOf(setAgents(set, { claudeDayAllowance: undefined }, NOW)).claudeDayAllowance).toBeUndefined()
  })
})
