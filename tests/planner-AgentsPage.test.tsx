// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AgentsPage } from '../src/planner/AgentsPage.tsx'
import { setAgents } from '../src/planner/agentSettings.ts'
import type { AgentActions } from '../src/planner/agentActions.ts'
import { sampleData as plainData } from './planner-fixtures.ts'
import { setCoding } from '../src/planner/codingSetting.ts'
import { reviewedTask } from './planner-work-fixtures.ts'

const NOW = new Date('2027-03-06T09:00:00.000Z')
// Coding with AI is on in these tests, as it is once a person turns it on ("Planner: a setting that turns on coding with AI").
const sampleData = (tasks: Parameters<typeof plainData>[0] = []) => setCoding(plainData(tasks), true, NOW)
afterEach(cleanup)

const actions = (): AgentActions => ({ setRoleAgents: vi.fn(() => true), claudeRunningLow: vi.fn(() => true), pauseWork: vi.fn(() => true), waitingLimit: vi.fn(() => true), claudeUsageLimit: vi.fn(() => true), codingWithAi: vi.fn(() => true) })
const row = (name: string): string => screen.getByRole('row', { name: new RegExp('^' + name) }).textContent ?? ''

describe('planner AgentsPage ("Planner: an Agents page with who does each role, and a Claude running low switch")', () => {
  it('roles: each role shows its first choice and the order in use; choosing another agent puts it first', () => {
    const a = actions()
    render(<AgentsPage data={sampleData([])} actions={a} />)
    expect(row('Typing the code')).toContain('Qwen, then Claude')
    fireEvent.change(screen.getByLabelText('First choice for Typing the code'), { target: { value: 'claude' } })
    expect(a.setRoleAgents).toHaveBeenCalledWith('build', ['claude', 'qwen'])
  })
  it('running-low ("Build queue: follow Claude\'s 5-hour and weekly limits, not a monthly cap"): the switch calls claudeRunningLow, and when on, every role with Claude first shows Gemini first', () => {
    const a = actions()
    const { rerender } = render(<AgentsPage data={sampleData([])} actions={a} />)
    fireEvent.click(screen.getByLabelText(/Claude running low/))
    expect(a.claudeRunningLow).toHaveBeenCalledWith(true)
    rerender(<AgentsPage data={setAgents(sampleData([]), { claudeRunningLow: true }, NOW)} actions={a} />)
    expect([row('Fixing'), row('Cards and tests'), row('Review')]).toEqual([
      expect.stringContaining('Gemini, then Claude'), expect.stringContaining('Gemini, then Claude'), expect.stringContaining('Gemini, then Claude')])
  })
  it('pause: Pause all new work pauses, and once paused the page says so and offers Resume', () => {
    const a = actions()
    const { rerender } = render(<AgentsPage data={sampleData([])} actions={a} />)
    expect(screen.getByRole('status').textContent).toBe('New work starts as usual.')
    fireEvent.click(screen.getByRole('button', { name: 'Pause all new work' }))
    expect(a.pauseWork).toHaveBeenCalledWith(true)
    rerender(<AgentsPage data={setAgents(sampleData([]), { paused: true }, NOW)} actions={a} />)
    expect(screen.getByRole('status').textContent).toBe('Paused: no new work starts until you press Resume.')
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }))
    expect(a.pauseWork).toHaveBeenCalledWith(false)
  })
  it('numbers ("Build queue: follow Claude\'s 5-hour and weekly limits, not a monthly cap"): the waiting limit and Claude\'s usage limit save only on their Save button, and a blank usage limit is the runner\'s 80%', () => {
    const a = actions()
    render(<AgentsPage data={sampleData([reviewedTask()])} actions={a} />)
    fireEvent.change(screen.getByLabelText('Stop new builds when this many items wait on you'), { target: { value: '3' } })
    expect(a.waitingLimit).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Save: Stop new builds when this many items wait on you' }))
    expect(a.waitingLimit).toHaveBeenCalledWith(3)
    fireEvent.click(screen.getByRole('button', { name: "Save: Running low at this share of Claude's limit (%)" }))
    expect(a.claudeUsageLimit).toHaveBeenCalledWith(null)
    const text = screen.getByRole('region', { name: 'Agents' }).textContent ?? ''
    for (const part of ["Claude's 5-hour and weekly limits", 'at 80% unless you set another share', 'Planner cannot see that use']) expect(text).toContain(part)
    expect(text).not.toMatch(/monthly/i)
  })
  it('scoreboard ("Planner: an agent scoreboard and monthly cost per role from the runners\' logs"): this month\'s passes, tries and tokens per agent and role, from the work orders\' steps', () => {
    render(<AgentsPage data={sampleData([reviewedTask()])} actions={actions()} now={NOW} />)
    const board = screen.getByRole('table', { name: 'This month by agent and role' })
    expect([...board.querySelectorAll('tbody tr')].map((r) => [...r.querySelectorAll('td')].map((c) => c.textContent))).toEqual([
      ['Qwen', 'Typing the code', '1', '2', '0'], ['Claude', 'Testing', '1', '1', '0']])
    cleanup()
    render(<AgentsPage data={sampleData([reviewedTask()])} actions={actions()} now={new Date('2027-05-01T09:00:00.000Z')} />)
    expect(screen.getByText('No steps have run this month.')).toBeTruthy()
  })
  it('coding-off ("Planner: a setting that turns on coding with AI"): with Coding with AI off, the page says where to turn it on and shows no settings', () => {
    render(<AgentsPage data={plainData([])} actions={actions()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Agents' })).toBeTruthy()
    expect(screen.getByText(/^Coding with AI is off/).textContent).toContain('Turn it on in Settings')
    expect(screen.queryByRole('button', { name: 'Pause all new work' })).toBeNull()
  })
})
