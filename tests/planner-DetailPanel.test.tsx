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
    const head = container.querySelector('aside.detail > div.detail-head')
    expect(Array.from(head?.children ?? []).map((e) => e.textContent)).toEqual(['Task details', 'Close'])
    expect(head?.querySelector('button')?.className).toBe('secondary')
    const row = container.querySelector('aside.detail > div.detail-buttons')
    expect(Array.from(row?.children ?? []).map((e) => e.textContent)).toEqual(['Add to My Day', 'Delete task'])
    expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(1)
    expect(container.querySelector('aside.detail')?.hasAttribute('inert')).toBe(false)
  })
  it('inert', () => {
    const { container } = render(<DetailPanel {...props({ inert: true })} />)
    expect(container.querySelector('aside.detail')?.hasAttribute('inert')).toBe(true)
  })
  it('buttons', async () => {
    const p = props()
    const { rerender } = render(<DetailPanel {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add to My Day' }))
    expect(p.onMyDay).toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Download reminder' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Delete task' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this task' }))
    expect(p.onDelete).toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(p.onClose).toHaveBeenCalled()
    expect(p.onSave).not.toHaveBeenCalled()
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
    expect(value('Done when')).toBe('')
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
    expect(p.onSave).toHaveBeenCalledWith({ title: 'Buy bread', listId: 'tasks', due: null, remind: null, repeat: 'weekly', notes: 'Full cream', doneWhen: '' })
    unmount()
    const q = props({ extras: true })
    render(<DetailPanel {...q} />)
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'high')
    await userEvent.selectOptions(screen.getByLabelText('Focus plan'), 'p1')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(q.onSave).toHaveBeenCalledWith({ title: 'Buy milk', listId: 'shop', due: '2027-03-04', remind: null, repeat: 'none', notes: 'Full cream', doneWhen: '', priority: 'high', focusId: 'p1' })
  })
  it('children', () => {
    render(<DetailPanel {...props()}><p>Steps go here</p></DetailPanel>)
    expect(screen.getByText('Steps go here')).toBeTruthy()
  })
  it('saved-note', async () => {
    render(<DetailPanel {...props()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(screen.getByRole('status').textContent).toBe('Changes saved.')
    await userEvent.type(screen.getByLabelText('Notes'), '!')
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('close-saves', async () => {
    const p = props()
    const first = render(<DetailPanel {...p} />)
    await userEvent.clear(screen.getByLabelText('Title'))
    await userEvent.type(screen.getByLabelText('Title'), 'Buy oat milk')
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(p.onSave).toHaveBeenCalledWith(expect.objectContaining({ title: 'Buy oat milk', notes: 'Full cream', due: '2027-03-04' }))
    expect(p.onClose).toHaveBeenCalledTimes(1)
    first.unmount()
    const refused = props({ onSave: vi.fn(() => false) })
    render(<DetailPanel {...refused} />)
    await userEvent.clear(screen.getByLabelText('Title'))
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(refused.onSave).toHaveBeenCalledTimes(1)
    expect(refused.onClose).not.toHaveBeenCalled()
  })
  it('escape', async () => {
    const p = props()
    render(<DetailPanel {...p} />)
    screen.getByLabelText('Notes').focus()
    await userEvent.keyboard('{Escape}')
    expect(p.onClose).toHaveBeenCalledTimes(1)
  })
  it('delete-confirm', async () => {
    const p = props()
    render(<DetailPanel {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete task' }))
    expect(p.onDelete).not.toHaveBeenCalled()
    expect(screen.getByText('Delete this task? This cannot be undone.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Yes, delete this task' }).className).toBe('danger')
    expect(screen.getByRole('button', { name: 'Keep it' }).className).toBe('secondary')
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(screen.getByRole('button', { name: 'Delete task' })).toBeTruthy()
    expect(p.onDelete).not.toHaveBeenCalled()
  })
  it('leave-saves', async () => {
    const p = props()
    const first = render(<DetailPanel {...p} />)
    await userEvent.type(screen.getByLabelText('Notes'), ' and oat')
    first.unmount()
    expect(p.onSave).toHaveBeenCalledTimes(1)
    expect(p.onSave).toHaveBeenCalledWith(expect.objectContaining({ notes: 'Full cream and oat' }))
    const same = props()
    render(<DetailPanel {...same} />).unmount()
    expect(same.onSave).not.toHaveBeenCalled()
    const closed = props()
    const second = render(<DetailPanel {...closed} />)
    await userEvent.type(screen.getByLabelText('Notes'), '!')
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    second.unmount()
    expect(closed.onSave).toHaveBeenCalledTimes(1)
    const gone = props()
    const third = render(<DetailPanel {...gone} />)
    await userEvent.type(screen.getByLabelText('Notes'), '!')
    await userEvent.click(screen.getByRole('button', { name: 'Delete task' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this task' }))
    third.unmount()
    expect(gone.onSave).not.toHaveBeenCalled()
    const blank = props()
    const fourth = render(<DetailPanel {...blank} />)
    await userEvent.clear(screen.getByLabelText('Title'))
    fourth.unmount()
    expect(blank.onSave).not.toHaveBeenCalled()
  })
  it('done-when', async () => {
    const p = props()
    render(<DetailPanel {...p} />)
    await userEvent.type(screen.getByLabelText('Done when'), 'Tests pass')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(p.onSave).toHaveBeenLastCalledWith(expect.objectContaining({ doneWhen: 'Tests pass' }))
  })
})
