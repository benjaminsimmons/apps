// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DetailPanel, type DetailPanelProps } from '../src/planner/DetailPanel.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const plans = [
  { id: 'p1', name: 'Spring clean', goal: '', start: '2027-03-01', end: '2027-03-14', finished: false, updatedAt: '2027-03-01T00:00:00.000Z' },
  { id: 'p0', name: 'Old plan', goal: '', start: '2027-01-01', end: '2027-01-14', finished: true, updatedAt: '2027-03-01T00:00:00.000Z' },
]
const props = (extra: Partial<DetailPanelProps> = {}): DetailPanelProps => ({
  task: sampleTask('t', 'shop', { title: 'Buy milk', due: '2027-03-04', notes: 'Full cream' }), lists: sampleData().lists, plans,
  extras: false, today: '2027-03-02', onSave: vi.fn(() => true), onMyDay: vi.fn(), onDelete: vi.fn(), onClose: vi.fn(), onReminderFile: vi.fn(), ...extra,
})
const value = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).value

describe('DetailPanel', () => {
  it('panel', () => {
    const { container } = render(<DetailPanel {...props()} />)
    expect(container.querySelector('aside.detail')?.getAttribute('aria-labelledby')).toBe('detail-title')
    expect(screen.getByRole('heading', { level: 2, name: 'Task details' }).id).toBe('detail-title')
  })
  it('buttons', async () => {
    const p = props()
    const { rerender } = render(<DetailPanel {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add to My Day' }))
    expect(p.onMyDay).toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Download reminder' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Delete task' }))
    expect(p.onDelete).toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(p.onClose).toHaveBeenCalled()
    rerender(<DetailPanel {...p} task={sampleTask('t', 'shop', { myDay: '2027-03-02', remind: '2027-03-04T09:00' })} />)
    expect(screen.getByRole('button', { name: 'Remove from My Day' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Download reminder' }))
    expect(p.onReminderFile).toHaveBeenCalled()
  })
  it('button styles', () => {
    const p = props()
    const { rerender } = render(<DetailPanel {...p} />)
    const cls = (name: string) => screen.getByRole('button', { name }).className
    expect(cls('Add to My Day')).toBe('secondary')
    expect(cls('Delete task')).toBe('danger')
    expect(cls('Close')).toBe('secondary')
    expect(cls('Save changes')).toBe('')
    rerender(<DetailPanel {...p} task={sampleTask('t', 'shop', { myDay: '2027-03-02', remind: '2027-03-04T09:00' })} />)
    expect(cls('Remove from My Day')).toBe('secondary')
    expect(cls('Download reminder')).toBe('secondary')
  })
  it('fields', () => {
    render(<DetailPanel {...props()} />)
    expect(value('Title')).toBe('Buy milk')
    expect(value('List')).toBe('shop')
    expect(value('Due date')).toBe('2027-03-04')
    expect(value('Reminder')).toBe('')
    expect(value('Repeat')).toBe('none')
    expect(value('Notes')).toBe('Full cream')
    const repeat = screen.getByLabelText('Repeat') as HTMLSelectElement
    expect(Array.from(repeat.options).map((o) => [o.value, o.textContent])).toEqual([
      ['none', 'Does not repeat'], ['daily', 'Every day'], ['weekdays', 'Every weekday'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year'],
    ])
    expect(screen.queryByLabelText('Priority')).toBeNull()
    expect(screen.getByLabelText('Title').hasAttribute('required')).toBe(false)
  })
  it('extras-fields', () => {
    render(<DetailPanel {...props({ extras: true })} />)
    const prio = screen.getByLabelText('Priority') as HTMLSelectElement
    expect(Array.from(prio.options).map((o) => o.textContent)).toEqual(['No priority', 'High', 'Medium', 'Low'])
    const focus = screen.getByLabelText('Focus plan') as HTMLSelectElement
    expect(Array.from(focus.options).map((o) => o.textContent)).toEqual(['Not in a Focus plan', 'Spring clean'])
  })
  it('save', async () => {
    const p = props()
    const { unmount } = render(<DetailPanel {...p} />)
    await userEvent.clear(screen.getByLabelText('Title'))
    await userEvent.type(screen.getByLabelText('Title'), 'Buy bread')
    await userEvent.selectOptions(screen.getByLabelText('List'), 'tasks')
    await userEvent.clear(screen.getByLabelText('Due date'))
    await userEvent.selectOptions(screen.getByLabelText('Repeat'), 'weekly')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(p.onSave).toHaveBeenCalledWith({ title: 'Buy bread', listId: 'tasks', due: null, remind: null, repeat: 'weekly', notes: 'Full cream' })
    unmount()
    const q = props({ extras: true })
    render(<DetailPanel {...q} />)
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'high')
    await userEvent.selectOptions(screen.getByLabelText('Focus plan'), 'p1')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(q.onSave).toHaveBeenCalledWith({ title: 'Buy milk', listId: 'shop', due: '2027-03-04', remind: null, repeat: 'none', notes: 'Full cream', priority: 'high', focusId: 'p1' })
  })
  it('children', () => {
    render(<DetailPanel {...props()}><p>Steps go here</p></DetailPanel>)
    expect(screen.getByText('Steps go here')).toBeTruthy()
  })
})
