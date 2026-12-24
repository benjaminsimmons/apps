// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { WaitingPage, type WaitingPageProps } from '../src/planner/WaitingPage.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { reviewedTask, work } from './planner-work-fixtures.ts'
import { setCoding } from '../src/planner/codingSetting.ts'

const props = (extra: Partial<WaitingPageProps> = {}): WaitingPageProps => ({
  data: sampleData([sampleTask('a', 'shop', { title: 'Plan the shed', waiting: 'plan' }), sampleTask('b', 'tasks', { title: 'Build the shed', waiting: 'build' }), sampleTask('c', 'tasks', { title: 'Paint' })]),
  onOpen: vi.fn(), onApprove: vi.fn(() => true), onAskForChanges: vi.fn(() => true), onDecide: vi.fn(() => true), onApproveMainRelease: vi.fn(() => true), ...extra,
})

describe('WaitingPage', () => {
  it('groups: plans to approve and builds to check, each task with its list, and a title opens it', async () => {
    const p = props()
    render(<WaitingPage {...p} />)
    expect(screen.getByText('2 tasks are waiting for you.')).toBeTruthy()
    const plans = screen.getByRole('region', { name: 'Plans to approve (1)' })
    expect(within(plans).getByRole('listitem').textContent).toContain('Shopping')
    expect(within(screen.getByRole('region', { name: 'Builds to check (1)' })).getByRole('button', { name: 'Build the shed' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Plan the shed' }))
    expect(p.onOpen).toHaveBeenCalledWith('a')
  })
  it('answers: Approve passes the task on; Ask for changes asks what should change, then sends it back', async () => {
    const p = props()
    render(<WaitingPage {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Approve: Plan the shed' }))
    expect(p.onApprove).toHaveBeenCalledWith('a')
    await userEvent.click(screen.getByRole('button', { name: 'Ask for changes: Build the shed' }))
    await userEvent.type(screen.getByLabelText('What should change: Build the shed'), 'Add a window')
    await userEvent.click(screen.getByRole('button', { name: 'Send back' }))
    expect(p.onAskForChanges).toHaveBeenCalledWith('b', 'Add a window')
    expect(screen.queryByLabelText('What should change: Build the shed')).toBeNull()
  })
  it('empty: with nothing waiting the page says so', () => {
    render(<WaitingPage {...props({ data: sampleData() })} />)
    expect(screen.getByText('Nothing is waiting for you.')).toBeTruthy()
    expect(screen.getAllByText('None.')).toHaveLength(2)   // Plans to approve, Builds to check: Work to approve needs Coding with AI on
    expect(screen.queryByRole('region', { name: /^Work to approve/ })).toBeNull()
  })
  it('work: tasks waiting on a document count, and show under Work to approve ("Planner: approve or send back from Waiting for Ben")', () => {
    const p = props({ data: sampleData([sampleTask('a', 'tasks', { waiting: 'plan' }), reviewedTask()]) })
    render(<WaitingPage {...p} />)
    expect(screen.getByText('2 tasks are waiting for you.')).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'Work to approve (1)' })).getByRole('article', { name: 'Add the Agents page' })).toBeTruthy()
  })
  it('once: a task with both the older waiting field and a work order waiting for Ben shows and counts once, under Work to approve ("Planner: a task shows once on Waiting for Ben")', () => {
    const p = props({ data: sampleData([reviewedTask({ waiting: 'build' })]) })
    render(<WaitingPage {...p} />)
    expect(screen.getByText('1 task is waiting for you.')).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'Work to approve (1)' })).getByRole('article', { name: 'Add the Agents page' })).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'Builds to check (0)' })).getByText('None.')).toBeTruthy()
  })
  it('main release ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"): released tasks wait for one Approve, only with Coding with AI on', async () => {
    const done = sampleTask('r', 'tasks', { title: 'Released one', done: true, work: work({ checks: [{ name: 'released', passed: true, at: '2027-03-05T10:00:00.000Z', output: 'x' }] }) })
    const p = props({ data: sampleData([done]) })
    render(<WaitingPage {...p} />)
    const region = screen.getByRole('region', { name: 'Release to main (1)' })
    expect(within(region).getByText('Released one')).toBeTruthy()
    await userEvent.click(within(region).getByRole('button', { name: 'Approve the release to main' }))
    expect(p.onApproveMainRelease).toHaveBeenCalledOnce()
  })
  it('no-ben ("Planner: name the waiting page for whoever uses Planner"): the page is "Waiting for you", and with work waiting it never says Ben', () => {
    const { container } = render(<WaitingPage {...props({ data: sampleData([sampleTask('a', 'tasks', { waiting: 'plan' }), reviewedTask()]) })} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Waiting for you' })).toBeTruthy()
    expect(container.textContent).not.toMatch(/\bBen\b/)
  })
  it('coding-off ("Planner: a setting that turns on coding with AI"): with Coding with AI switched off, Work to approve is hidden and a task waiting on its older field shows', () => {
    const p = props({ data: setCoding(sampleData([reviewedTask({ waiting: 'build' })]), false, new Date('2027-03-06T09:00:00.000Z')) })
    render(<WaitingPage {...p} />)
    expect(screen.queryByRole('region', { name: /^Work to approve/ })).toBeNull()
    expect(screen.getByText('1 task is waiting for you.')).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'Builds to check (1)' })).getByText('Add the Agents page')).toBeTruthy()
  })
})
