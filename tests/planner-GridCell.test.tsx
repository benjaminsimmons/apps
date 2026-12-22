// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { GridCell } from '../src/planner/GridCell.tsx'

describe('GridCell', () => {
  it('controls: each kind of cell has its own control, named by its label, and none shows its text', () => {
    const { container, rerender } = render(<GridCell editor={{ kind: 'none', value: '' }} label="Steps: Paint" text="1 of 2" onSave={vi.fn()} />)
    expect(container.textContent).toBe('1 of 2')
    rerender(<GridCell editor={{ kind: 'date', value: '2027-03-09' }} label="Due date: Paint" text="" onSave={vi.fn()} />)
    expect(screen.getByLabelText('Due date: Paint')).toHaveProperty('type', 'date')
    rerender(<GridCell editor={{ kind: 'datetime', value: '' }} label="Reminder: Paint" text="" onSave={vi.fn()} />)
    expect(screen.getByLabelText('Reminder: Paint')).toHaveProperty('type', 'datetime-local')
    rerender(<GridCell editor={{ kind: 'choice', value: 'b', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] }} label="Pick: Paint" text="" onSave={vi.fn()} />)
    expect(screen.getByLabelText('Pick: Paint')).toHaveProperty('value', 'b')
    rerender(<GridCell editor={{ kind: 'number', value: '3' }} label="Tins: Paint" text="" onSave={vi.fn()} />)
    expect(screen.getByLabelText('Tins: Paint')).toHaveProperty('inputMode', 'decimal')
  })
  it('save: a text box saves on Enter or when left, once for the same text; a check box saves when changed', async () => {
    const onSave = vi.fn(() => true)
    const { rerender } = render(<GridCell editor={{ kind: 'text', value: 'Acme' }} label="Supplier: Paint" text="" onSave={onSave} />)
    const box = screen.getByLabelText('Supplier: Paint')
    await userEvent.type(box, ' Ltd{Enter}')
    await userEvent.tab()
    expect(onSave.mock.calls).toEqual([['Acme Ltd']])
    rerender(<GridCell editor={{ kind: 'check', value: false }} label="Approved: Paint" text="" onSave={onSave} />)
    await userEvent.click(screen.getByLabelText('Approved: Paint'))
    expect(onSave).toHaveBeenLastCalledWith(true)
  })
  it('refused: a refused change puts the saved value back, Escape undoes typing, and a value saved elsewhere replaces the box', async () => {
    const { rerender } = render(<GridCell editor={{ kind: 'number', value: '' }} label="Tins: Paint" text="" onSave={() => false} />)
    const tins = screen.getByLabelText('Tins: Paint') as HTMLInputElement
    await userEvent.type(tins, 'lots{Enter}')
    expect(tins.value).toBe('')
    await userEvent.type(tins, '7{Escape}')
    expect(tins.value).toBe('')
    rerender(<GridCell editor={{ kind: 'number', value: '9' }} label="Tins: Paint" text="" onSave={() => false} />)
    expect(tins.value).toBe('9')
  })
})
