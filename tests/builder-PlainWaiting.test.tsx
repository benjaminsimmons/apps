// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PlainWaiting, type PlainWaitingProps } from '../src/builder/PlainWaiting.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { onTestTask } from './planner-work-fixtures.ts'
import { setCoding } from '../src/planner/codingSetting.ts'

const props = (extra: Partial<PlainWaitingProps> = {}): PlainWaitingProps => ({
  data: sampleData([sampleTask('a', 'shop', { title: 'Plan the shed', waiting: 'plan' }), sampleTask('b', 'tasks', { title: 'Build the shed', waiting: 'build' }), sampleTask('c', 'tasks', { title: 'Paint' })]),
  onOpen: vi.fn(), onApprove: vi.fn(() => true), onAskForChanges: vi.fn(() => true), ...extra,
})

describe('PlainWaiting', () => {
  it('groups: plans to approve and builds to check, each task with its list, and a title opens it', async () => {
    const p = props()
    render(<PlainWaiting {...p} />)
    const plans = screen.getByRole('region', { name: 'Plans to approve (1)' })
    expect(within(plans).getByRole('listitem').textContent).toContain('Shopping')
    expect(within(screen.getByRole('region', { name: 'Builds to check (1)' })).getByRole('button', { name: 'Build the shed' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Plan the shed' }))
    expect(p.onOpen).toHaveBeenCalledWith('a')
  })
  it('answers: Approve passes the task on; Ask for changes asks what should change, then sends it back', async () => {
    const p = props()
    render(<PlainWaiting {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Approve: Plan the shed' }))
    expect(p.onApprove).toHaveBeenCalledWith('a')
    await userEvent.click(screen.getByRole('button', { name: 'Ask for changes: Build the shed' }))
    await userEvent.type(screen.getByLabelText('What should change: Build the shed'), 'Add a window')
    await userEvent.click(screen.getByRole('button', { name: 'Send back' }))
    expect(p.onAskForChanges).toHaveBeenCalledWith('b', 'Add a window')
    expect(screen.queryByLabelText('What should change: Build the shed')).toBeNull()
  })
  it('empty: with nothing waiting there is nothing to show', () => {
    const { container } = render(<PlainWaiting {...props({ data: sampleData() })} />)
    expect(container.textContent).toBe('')
  })
  it('work: a task whose work order waits too shows only with the work orders', () => {
    render(<PlainWaiting {...props({ data: sampleData([sampleTask('a', 'tasks', { waiting: 'plan' }), onTestTask({ waiting: 'build' })]) })} />)
    expect(screen.getAllByRole('region')).toHaveLength(1)
    expect(screen.getByRole('region', { name: 'Plans to approve (1)' })).toBeTruthy()
  })
  it('coding-off ("Planner: a setting that turns on coding with AI"): with Coding with AI switched off, a task waiting on its field shows', () => {
    render(<PlainWaiting {...props({ data: setCoding(sampleData([onTestTask({ waiting: 'build' })]), false, new Date('2027-03-06T09:00:00.000Z')) })} />)
    expect(within(screen.getByRole('region', { name: 'Builds to check (1)' })).getByText('Add the Agents page')).toBeTruthy()
  })
})
