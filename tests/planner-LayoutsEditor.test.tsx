// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LayoutsEditor, type LayoutsEditorProps } from '../src/planner/LayoutsEditor.tsx'
import type { TaskLayout } from '../src/planner/types.ts'

const layouts: TaskLayout[] = [
  { id: 'dated', name: 'Dated work', fields: ['due', 'remind', 'priority'] },
  { id: 'check', name: 'Checklist', fields: ['notes', 'steps'] },
]
const props = (extra: Partial<LayoutsEditorProps> = {}): LayoutsEditorProps => ({
  layouts, extras: false, onAdd: vi.fn(() => true), onEdit: vi.fn(() => true), onDelete: vi.fn(), ...extra,
})

describe('LayoutsEditor', () => {
  it('section', () => {
    const { container } = render(<LayoutsEditor {...props()} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Task layouts' }).id).toBe('layouts-title')
    expect(container.querySelector('section.layouts-editor')?.getAttribute('aria-labelledby')).toBe('layouts-title')
    expect(screen.getByText(/^A layout is the form Task details shows/).textContent).toBe(
      'A layout is the form Task details shows: which fields, and in what order, such as Due date and Reminder for dated work, or Notes and Steps for a checklist. Pick one for a list in its List options. Hidden fields keep their values.')
    expect(screen.queryByText('No layouts yet: every task shows all its fields.')).toBeNull()
  })
  it('none', () => {
    render(<LayoutsEditor {...props({ layouts: [] })} />)
    expect(screen.getByText('No layouts yet: every task shows all its fields.')).toBeTruthy()
  })
  it('layout-list: the extras fields are offered only with the extras on, and custom fields always', () => {
    const fields = [{ id: 's', name: 'Supplier', type: 'text' as const, updatedAt: '2027-03-01T00:00:00.000Z' }]
    const { rerender } = render(<LayoutsEditor {...props({ fields })} />)
    const dated = () => screen.getByRole('group', { name: 'Dated work' })
    expect(within(dated()).getAllByRole('listitem').map((li) => li.getAttribute('data-field'))).toEqual(['due', 'remind'])
    expect(within(dated()).getByRole('button', { name: 'Add Supplier' })).toBeTruthy()
    expect(within(dated()).queryByRole('button', { name: 'Add Size' })).toBeNull()
    rerender(<LayoutsEditor {...props({ fields, extras: true })} />)
    expect(within(dated()).getAllByRole('listitem').map((li) => li.getAttribute('data-field'))).toEqual(['due', 'remind', 'priority'])
    expect(within(dated()).getByRole('button', { name: 'Add Size' })).toBeTruthy()
  })
  it('change: a layout is edited by its own id, and a hidden field keeps its place', async () => {
    const p = props()
    render(<LayoutsEditor {...p} />)
    const dated = within(screen.getByRole('group', { name: 'Dated work' }))
    await userEvent.click(dated.getByRole('button', { name: 'Move down: Due date' }))
    expect(p.onEdit).toHaveBeenLastCalledWith('dated', { fields: ['remind', 'due', 'priority'] })
    await userEvent.type(dated.getByLabelText('Layout name: Dated work'), ' 2')
    await userEvent.click(dated.getByRole('button', { name: 'Rename layout: Dated work' }))
    expect(p.onEdit).toHaveBeenLastCalledWith('dated', { name: 'Dated work 2' })
  })
  it('delete', async () => {
    const p = props()
    render(<LayoutsEditor {...p} />)
    const b = screen.getByRole('button', { name: 'Delete layout: Checklist' })
    expect(b.textContent).toBe('Delete layout')
    expect(b.className).toBe('danger')
    await userEvent.click(b)
    expect(p.onDelete).toHaveBeenCalledWith('check')
  })
  it('new-layout', async () => {
    const p = props()
    const { container, rerender } = render(<LayoutsEditor {...p} />)
    const input = screen.getByLabelText('New layout') as HTMLInputElement
    expect(container.querySelector('form.new-layout > button[type="submit"]')?.textContent).toBe('Add layout')
    await userEvent.type(input, 'Errands{Enter}')
    expect(p.onAdd).toHaveBeenCalledWith('Errands')
    expect(input.value).toBe('')
    rerender(<LayoutsEditor {...props({ onAdd: vi.fn(() => false) })} />)
    await userEvent.type(input, 'Dated work{Enter}')
    expect(input.value).toBe('Dated work')
  })
})
