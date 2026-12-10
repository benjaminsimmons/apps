// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FocusView, type FocusViewProps } from '../src/planner/FocusView.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const at = '2027-03-01T00:00:00.000Z'
const data = () => {
  const d = sampleData([
    sampleTask('a', 'tasks', { title: 'Clear garage', focusId: 'p1' }),
    sampleTask('b', 'tasks', { title: 'Sort shed', focusId: 'p1', done: true }),
    sampleTask('c', 'tasks', { title: 'Old job', focusId: 'p0', done: true }),
  ])
  d.settings = { extras: true }
  d.plans = [
    { id: 'p0', name: 'January', goal: '', start: '2027-01-01', end: '2027-01-14', finished: true, updatedAt: at },
    { id: 'p1', name: 'Spring clean', goal: 'Clear the garage', start: '2027-03-01', end: '2027-03-03', finished: false, updatedAt: at },
  ]
  return d
}
const props = (extra: Partial<FocusViewProps> = {}): FocusViewProps => ({
  data: data(), today: '2027-03-02', onAddPlan: vi.fn(() => true), onFinish: vi.fn(), onToggle: vi.fn(), onImportant: vi.fn(), onOpen: vi.fn(), ...extra,
})

describe('FocusView', () => {
  it('heading', () => {
    render(<FocusView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Focus plans' }).id).toBe('view-title')
    expect(screen.getByText(/^A Focus plan is a short burst of work/)).toBeTruthy()
  })
  it('current', async () => {
    const p = props()
    const { container, rerender } = render(<FocusView {...p} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Spring clean' }).id).toBe('current-plan')
    expect(screen.getByText('Clear the garage')).toBeTruthy()
    expect(screen.getByText('Ends Tomorrow')).toBeTruthy()
    expect(screen.getByText('1 of 2 done')).toBeTruthy()
    expect(container.querySelectorAll('article.plan li.task')).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Finish this plan' }))
    expect(p.onFinish).toHaveBeenCalledWith('p1')
    rerender(<FocusView {...props({ data: sampleData() })} />)
    expect(container.querySelector('.empty')?.textContent).toBe('No Focus plan yet. Start one below.')
  })
  it('new-plan', async () => {
    const p = props()
    render(<FocusView {...p} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Start a Focus plan' })).toBeTruthy()
    expect((screen.getByLabelText('Start') as HTMLInputElement).value).toBe('2027-03-02')
    expect((screen.getByLabelText('End') as HTMLInputElement).value).toBe('2027-03-15')
    expect(screen.getByLabelText('End').hasAttribute('readonly')).toBe(false)
    await userEvent.clear(screen.getByLabelText('End'))
    await userEvent.type(screen.getByLabelText('End'), '2027-03-20')
    await userEvent.type(screen.getByLabelText('Name'), 'Tax time')
    await userEvent.type(screen.getByLabelText('Goal'), 'Lodge the return')
    await userEvent.click(screen.getByRole('button', { name: 'Start plan' }))
    expect(p.onAddPlan).toHaveBeenCalledWith('Tax time', 'Lodge the return', '2027-03-02', '2027-03-20')
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('')
  })
  it('earlier', () => {
    render(<FocusView {...props()} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Finished plans' })).toBeTruthy()
    expect(screen.getByText('January: 1 of 1 done')).toBeTruthy()
  })
})
