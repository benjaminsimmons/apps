// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BuilderWaitingPage, type BuilderWaitingPageProps } from '../src/builder/BuilderWaitingPage.tsx'
import { setCoding } from '../src/planner/codingSetting.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { onTestTask, step, work } from './planner-work-fixtures.ts'

const props = (data: BuilderWaitingPageProps['data']): BuilderWaitingPageProps => ({ data, onOpen: vi.fn(), onApproveMainRelease: vi.fn(() => true), onApprove: vi.fn(() => true), onAskForChanges: vi.fn(() => true), onTryAgain: vi.fn(() => true), onTakeOut: vi.fn(() => true), onStart: vi.fn(() => true) })

describe('BuilderWaitingPage', () => {
  it('work: a build on the test site shows once under Work to approve, even with the older waiting field set too ("Planner: a task shows once on Waiting for Ben")', () => {
    const { container } = render(<BuilderWaitingPage {...props(sampleData([onTestTask({ waiting: 'build' })]))} />)
    expect(screen.getByText('1 task is waiting for you.')).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'Work to approve (1)' })).getByRole('article', { name: 'Add the Agents page' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: /in Planner$/ })).toBeNull()
    expect(container.textContent).not.toMatch(/\bBen\b/)
  })
  it('others: tasks with the Waiting for you field set are listed and counted here too ("Planner: Waiting for you moves to App Builder")', () => {
    render(<BuilderWaitingPage {...props(sampleData([sampleTask('a', 'tasks', { waiting: 'plan' }), onTestTask()]))} />)
    expect(screen.getByText('2 tasks are waiting for you.')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Plans to approve (1)' })).toBeTruthy()
  })
  it('main release ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"): released tasks wait for one Approve', async () => {
    const done = sampleTask('r', 'tasks', { title: 'Released one', done: true, work: work({ checks: [{ name: 'released', passed: true, at: '2027-03-05T10:00:00.000Z', output: 'x' }] }) })
    const p = props(sampleData([done]))
    render(<BuilderWaitingPage {...p} />)
    expect(screen.getByText('A release to main is waiting for you.')).toBeTruthy()
    const region = screen.getByRole('region', { name: 'Release to main (1)' })
    await userEvent.click(within(region).getByRole('button', { name: 'Approve the release to main' }))
    expect(p.onApproveMainRelease).toHaveBeenCalledOnce()
  })
  it('stopped ("Build queue: when an agent uses up its tries at a build or fix, the task tells you and says what you can do"): a stopped task is counted and says why, and Try again sends it back', async () => {
    const stuck = sampleTask('s', 'tasks', { title: 'Shed', work: work({ checks: [{ name: 'stopped', passed: false, at: '2027-03-05T11:00:00.000Z', output: 'No agent is left for the build step.' }] }) })
    const p = props(sampleData([stuck]))
    render(<BuilderWaitingPage {...p} />)
    expect(screen.getByText('1 task is waiting for you.')).toBeTruthy()
    const region = screen.getByRole('region', { name: 'Stopped (1)' })
    expect(within(region).getByText('No agent is left for the build step.')).toBeTruthy()
    await userEvent.click(within(region).getByRole('button', { name: 'Try again: Shed' }))
    expect(p.onTryAgain).toHaveBeenCalledWith('s')
    expect(screen.getByRole('region', { name: 'Being worked on (0)' })).toBeTruthy()
  })
  it('taken out ("App Builder: take one task out of the build queue without stopping the rest"): a task under way has a button that takes it out, and one taken out has Start work', async () => {
    const going = sampleTask('g', 'tasks', { title: 'Shed', work: work() })
    const held = sampleTask('h', 'tasks', { title: 'Gate', work: { ...work(), queue: { out: true, at: '2027-03-05T10:00:00.000Z' } } })
    const p = props(sampleData([going, held]))
    render(<BuilderWaitingPage {...p} />)
    expect(screen.getByText('No work is waiting for you.')).toBeTruthy()
    await userEvent.click(within(screen.getByRole('region', { name: 'Being worked on (1)' })).getByRole('button', { name: 'Take out of the queue: Shed' }))
    expect(p.onTakeOut).toHaveBeenCalledWith('g')
    await userEvent.click(within(screen.getByRole('region', { name: 'Taken out of the queue (1)' })).getByRole('button', { name: 'Start work: Gate' }))
    expect(p.onStart).toHaveBeenCalledWith(['h'])
  })
  it('working ("App Builder: Waiting for you shows what is being worked on now"): a started task shows its step, its agent and its last step, and is not counted as waiting', async () => {
    const going = sampleTask('g', 'tasks', { title: 'Shed', work: work({ roles: { cards: 'claude', build: 'qwen' }, steps: [step('cards', 'claude')], documents: [{ type: 'cards', round: 1, body: '# Brief', submittedAt: '2027-03-05T10:00:00.000Z', by: 'claude' }] }) })
    const p = props(sampleData([going]))
    render(<BuilderWaitingPage {...p} />)
    expect(screen.getByText('No work is waiting for you.')).toBeTruthy()
    const row = within(screen.getByRole('region', { name: 'Being worked on (1)' })).getByRole('article', { name: 'Shed' })
    expect(within(row).getByText('Writing the code, by Qwen')).toBeTruthy()
    expect(within(row).getByText(/^Last step: Writing the brief, by Claude, finished, .*Mar.*\.$/)).toBeTruthy()
    await userEvent.click(within(row).getByRole('button', { name: 'Shed' }))
    expect(p.onOpen).toHaveBeenCalledWith('g')
  })
  it('working: with nothing under way the page says so', () => {
    render(<BuilderWaitingPage {...props(setCoding(sampleData([]), true, new Date('2027-03-06T09:00:00.000Z')))} />)
    expect(screen.getByText(/^No work is under way/)).toBeTruthy()
    expect(screen.queryByRole('region', { name: /^Stopped/ })).toBeNull()
  })
  it('coding-off: with Coding with AI off the page says so and links to Settings', () => {
    render(<BuilderWaitingPage {...props(setCoding(sampleData([onTestTask()]), false, new Date('2027-03-06T09:00:00.000Z')))} />)
    expect(screen.getByText(/^Coding with AI is off/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Settings' }).getAttribute('href')).toBe('#/builder/settings')
    expect(screen.queryByRole('region', { name: /^Work to approve/ })).toBeNull()
  })
  it('coding-off: a task with the field set can still be answered', () => {
    render(<BuilderWaitingPage {...props(setCoding(sampleData([sampleTask('a', 'tasks', { title: 'Shed', waiting: 'plan' })]), false, new Date('2027-03-06T09:00:00.000Z')))} />)
    expect(screen.getByRole('button', { name: 'Approve: Shed' })).toBeTruthy()
  })
})
