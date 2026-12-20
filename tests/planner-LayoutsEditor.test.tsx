// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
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
    expect(screen.getByText(/^A layout is a set of the fields Task details shows/).textContent).toBe(
      'A layout is a set of the fields Task details shows, such as Due date and Reminder for dated work, or Notes and Steps for a checklist. Pick one for a list in its List options. Hidden fields keep their values.')
    expect(screen.queryByText('No layouts yet: every task shows all its fields.')).toBeNull()
  })
  it('none', () => {
    render(<LayoutsEditor {...props({ layouts: [] })} />)
    expect(screen.getByText('No layouts yet: every task shows all its fields.')).toBeTruthy()
  })
  it('layout-list', async () => {
    const p = props()
    const { container } = render(<LayoutsEditor {...p} />)
    const sets = Array.from(container.querySelectorAll('fieldset.layout'))
    expect(sets.map((f) => f.querySelector('legend')?.textContent)).toEqual(['Dated work', 'Checklist'])
    expect(Array.from(sets[0].querySelectorAll('label')).map((l) => l.textContent)).toEqual(
      ['List', 'Due date', 'Reminder', 'Repeat', 'Notes', 'Done when', 'Steps'])
    const due = screen.getByLabelText('Due date', { selector: '#layout-dated-due' }) as HTMLInputElement
    expect(due.checked).toBe(true)
    expect((container.querySelector('#layout-dated-notes') as HTMLInputElement).checked).toBe(false)
    await userEvent.click(due)
    expect(p.onEdit).toHaveBeenLastCalledWith('dated', { fields: ['remind', 'priority'] })
    await userEvent.click(container.querySelector('#layout-check-list') as HTMLInputElement)
    expect(p.onEdit).toHaveBeenLastCalledWith('check', { fields: ['notes', 'steps', 'list'] })
  })
  it('layout-list-extras', () => {
    const { container } = render(<LayoutsEditor {...props({ extras: true })} />)
    expect(Array.from(container.querySelectorAll('fieldset.layout')[0].querySelectorAll('label')).map((l) => l.textContent)).toEqual(
      ['List', 'Due date', 'Reminder', 'Repeat', 'Notes', 'Done when', 'Priority', 'Focus plan', 'Size', 'Tokens', 'Steps'])
    expect((container.querySelector('#layout-dated-priority') as HTMLInputElement).checked).toBe(true)
  })
  it('custom-fields: offered after the built-in ones', async () => {
    const p = props({ fields: [{ id: 's', name: 'Supplier', type: 'text', updatedAt: '2027-03-01T00:00:00.000Z' }] })
    const { container } = render(<LayoutsEditor {...p} />)
    expect(Array.from(container.querySelectorAll('fieldset.layout')[0].querySelectorAll('label')).at(-1)?.textContent).toBe('Supplier')
    await userEvent.click(screen.getAllByLabelText('Supplier')[1])
    expect(p.onEdit).toHaveBeenLastCalledWith('check', { fields: ['notes', 'steps', 'custom:s'] })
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
