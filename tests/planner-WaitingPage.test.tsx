// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { WaitingPage, type WaitingPageProps } from '../src/planner/WaitingPage.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const props = (extra: Partial<WaitingPageProps> = {}): WaitingPageProps => ({
  data: sampleData([sampleTask('a', 'shop', { title: 'Plan the shed', waiting: 'plan' }), sampleTask('b', 'tasks', { title: 'Build the shed', waiting: 'build' }), sampleTask('c', 'tasks', { title: 'Paint' })]),
  onOpen: vi.fn(), onApprove: vi.fn(() => true), onAskForChanges: vi.fn(() => true), ...extra,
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
    expect(screen.getAllByText('None.')).toHaveLength(2)
  })
})
