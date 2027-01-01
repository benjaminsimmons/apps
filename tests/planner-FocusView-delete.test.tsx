// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FocusView, type FocusViewProps } from '../src/planner/FocusView.tsx'
import { addPlan, deletePlan, finishPlan } from '../src/planner/focus.ts'
import { T0, T1, sampleData, sampleTask } from './planner-fixtures.ts'

const QUESTION = 'Delete this Focus plan? Its tasks stay in their lists. This cannot be undone.'

const data = () => {
  let d = addPlan(sampleData([sampleTask('a', 'tasks', { focusId: 'p1' })]), 'January', '', '2027-01-01', '2027-01-14', 'p0', T0)
  d = finishPlan(d, 'p0', T0)
  return addPlan(d, 'Spring clean', '', '2027-03-01', '2027-03-14', 'p1', T0)
}
const props = (extra: Partial<FocusViewProps> = {}): FocusViewProps => ({
  data: data(), today: '2027-03-02', onAddPlan: vi.fn(() => true), onFinish: vi.fn(), onReopen: vi.fn(), onDeletePlan: vi.fn(),
  onToggle: vi.fn(), onImportant: vi.fn(), onOpen: vi.fn(), ...extra,
})
const button = (name: string) => screen.getByRole('button', { name })

describe('FocusView, deleting a plan', () => {
  it('open: asks first, then deletes that plan', async () => {
    const onDeletePlan = vi.fn()
    render(<FocusView {...props({ onDeletePlan })} />)
    expect(screen.queryByText(QUESTION)).toBeNull()
    expect(button('Delete plan: Spring clean').textContent).toBe('Delete plan')
    await userEvent.click(button('Delete plan: Spring clean'))
    expect(screen.getByText(QUESTION)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Delete plan: Spring clean' })).toBeNull()
    expect(onDeletePlan).not.toHaveBeenCalled()
    expect(button('Yes, delete this plan: Spring clean').textContent).toBe('Yes, delete this plan')
    await userEvent.click(button('Yes, delete this plan: Spring clean'))
    expect(onDeletePlan).toHaveBeenCalledTimes(1)
    expect(onDeletePlan).toHaveBeenCalledWith('p1')
  })
  it('finished: a finished plan can be deleted too, and only it is asked about', async () => {
    const onDeletePlan = vi.fn()
    render(<FocusView {...props({ onDeletePlan })} />)
    await userEvent.click(button('Delete plan: January'))
    expect(screen.getAllByText(QUESTION)).toHaveLength(1)
    expect(button('Delete plan: Spring clean')).toBeTruthy()
    await userEvent.click(button('Yes, delete this plan: January'))
    expect(onDeletePlan).toHaveBeenCalledTimes(1)
    expect(onDeletePlan).toHaveBeenCalledWith('p0')
  })
  it('keep: Keep it deletes nothing and brings the button back', async () => {
    const onDeletePlan = vi.fn()
    render(<FocusView {...props({ onDeletePlan })} />)
    await userEvent.click(button('Delete plan: Spring clean'))
    expect(button('Keep it: Spring clean').textContent).toBe('Keep it')
    await userEvent.click(button('Keep it: Spring clean'))
    expect(screen.queryByText(QUESTION)).toBeNull()
    expect(button('Delete plan: Spring clean')).toBeTruthy()
    expect(onDeletePlan).not.toHaveBeenCalled()
  })
  it('optional: no delete button without onDeletePlan', () => {
    render(<FocusView {...props({ onDeletePlan: undefined })} />)
    expect(screen.queryByRole('button', { name: /^Delete plan/ })).toBeNull()
  })
  it('empty: with no plans there is nothing to delete', () => {
    render(<FocusView {...props({ data: sampleData() })} />)
    expect(screen.getByText('No Focus plan yet. Start one below.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Delete plan/ })).toBeNull()
  })
  it('gone: deleted plans, open or finished, are not shown', () => {
    const { rerender } = render(<FocusView {...props({ data: deletePlan(data(), 'p1', T1) })} />)
    expect(screen.queryByRole('heading', { name: 'Spring clean' })).toBeNull()
    expect(screen.getByText('No Focus plan yet. Start one below.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Finished plans' })).toBeTruthy()
    rerender(<FocusView {...props({ data: deletePlan(data(), 'p0', T1) })} />)
    expect(screen.getByRole('heading', { name: 'Spring clean' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Finished plans' })).toBeNull()
    expect(screen.queryByText(/January/)).toBeNull()
  })
})
