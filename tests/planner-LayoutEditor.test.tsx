// @vitest-environment jsdom
import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LayoutEditor, type LayoutEditorProps } from '../src/planner/LayoutEditor.tsx'

const props = (extra: Partial<LayoutEditorProps> = {}): LayoutEditorProps => ({
  layout: { id: 'l', name: 'Buying', fields: ['due', 'priority', 'custom:s', 'notes'] },
  offered: [{ field: 'due', label: 'Due date' }, { field: 'notes', label: 'Notes' }, { field: 'steps', label: 'Steps' }, { field: 'custom:s', label: 'Supplier' }],
  onFields: vi.fn(), onRename: vi.fn(() => true), onDelete: vi.fn(), ...extra,
})
const rows = () => screen.queryAllByRole('listitem').map((li) => li.getAttribute('data-field'))

describe('LayoutEditor', () => {
  it('rows: the fields on the form, in its order, then the ones that are not', () => {
    const { container } = render(<LayoutEditor {...props()} />)
    expect(container.querySelector('fieldset.layout > legend')?.textContent).toBe('Buying')
    expect(screen.getByText('On the form, after Title. Drag to reorder.')).toBeTruthy()
    expect(rows()).toEqual(['due', 'custom:s', 'notes'])
    expect(screen.getAllByRole('listitem').map((li) => li.querySelector('span')?.textContent)).toEqual(['Due date', 'Supplier', 'Notes'])
    expect(screen.getByText('Not on the form')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /^Add / }).map((b) => b.textContent)).toEqual(['Add Steps'])
  })
  it('ends: no Move up on the first, no Move down on the last, and no empty parts', () => {
    render(<LayoutEditor {...props({ layout: { id: 'l', name: 'All', fields: ['due', 'notes', 'steps', 'custom:s'] } })} />)
    expect(screen.queryByRole('button', { name: 'Move up: Due date' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Move down: Supplier' })).toBeNull()
    expect(screen.queryByText('Not on the form')).toBeNull()
  })
  it('empty', () => {
    render(<LayoutEditor {...props({ layout: { id: 'l', name: 'None', fields: ['priority'] } })} />)
    expect(screen.getByText('Nothing yet: Task details shows only the title.')).toBeTruthy()
    expect(screen.queryByRole('list')).toBeNull()
  })
  it('move: the arrows swap neighbours, and a field not offered keeps its place', async () => {
    const p = props()
    render(<LayoutEditor {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Move up: Supplier' }))
    expect(p.onFields).toHaveBeenLastCalledWith(['custom:s', 'priority', 'due', 'notes'])
    await userEvent.click(screen.getByRole('button', { name: 'Move down: Supplier' }))
    expect(p.onFields).toHaveBeenLastCalledWith(['due', 'priority', 'notes', 'custom:s'])
  })
  it('drag', () => {
    const p = props()
    render(<LayoutEditor {...p} />)
    const [first, , last] = screen.getAllByRole('listitem')
    fireEvent(last, createEvent.dragStart(last))
    fireEvent(first, createEvent.dragOver(first))
    expect(first.className).toBe('drop-target')
    fireEvent(first, createEvent.drop(first))
    expect(p.onFields).toHaveBeenLastCalledWith(['notes', 'priority', 'due', 'custom:s'])
  })
  it('add-and-remove', async () => {
    const p = props()
    render(<LayoutEditor {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Remove: Due date' }))
    expect(p.onFields).toHaveBeenLastCalledWith(['priority', 'custom:s', 'notes'])
    await userEvent.click(screen.getByRole('button', { name: 'Add Steps' }))
    expect(p.onFields).toHaveBeenLastCalledWith(['due', 'priority', 'custom:s', 'notes', 'steps'])
  })
  it('rename-and-delete', async () => {
    const p = props()
    render(<LayoutEditor {...p} />)
    const name = screen.getByLabelText('Layout name: Buying')
    await userEvent.clear(name)
    await userEvent.type(name, 'Shopping{Enter}')
    expect(p.onRename).toHaveBeenCalledWith('Shopping')
    expect(screen.getByRole('status').textContent).toBe('Layout renamed.')
    const del = screen.getByRole('button', { name: 'Delete layout: Buying' })
    expect([del.textContent, del.className]).toEqual(['Delete layout', 'danger'])
    await userEvent.click(del)
    expect(p.onDelete).toHaveBeenCalled()
  })
})
