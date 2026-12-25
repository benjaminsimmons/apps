// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { StepsEditor, type StepsEditorProps } from '../src/planner/StepsEditor.tsx'
import { sampleTask } from './planner-fixtures.ts'

const task = sampleTask('t', 'tasks', { steps: [{ id: 's1', title: 'Pack bags', done: true }, { id: 's2', title: 'Book taxi', done: false }] })
const props = (extra: Partial<StepsEditorProps> = {}): StepsEditorProps => ({
  task, onAdd: vi.fn(() => true), onToggle: vi.fn(), onDelete: vi.fn(), onSuggest: null, suggesting: false, ...extra,
})

describe('StepsEditor', () => {
  it('section', () => {
    const { container } = render(<StepsEditor {...props()} />)
    expect(container.querySelector('section.steps')?.getAttribute('aria-labelledby')).toBe('steps-title')
    expect(screen.getByRole('heading', { level: 3, name: 'Steps' }).id).toBe('steps-title')
  })
  it('step-list', async () => {
    const p = props()
    render(<StepsEditor {...p} />)
    expect((screen.getByLabelText('Pack bags') as HTMLInputElement).checked).toBe(true)
    expect((screen.getByLabelText('Book taxi') as HTMLInputElement).checked).toBe(false)
    await userEvent.click(screen.getByLabelText('Book taxi'))
    expect(p.onToggle).toHaveBeenCalledWith('s2')
    await userEvent.click(screen.getByRole('button', { name: 'Delete step: Pack bags' }))
    expect(p.onDelete).toHaveBeenCalledWith('s1')
  })
  it('add-step', async () => {
    const p = props()
    const { rerender } = render(<StepsEditor {...p} />)
    const input = screen.getByLabelText('Add a step') as HTMLInputElement
    await userEvent.type(input, 'Lock up{Enter}')
    expect(p.onAdd).toHaveBeenCalledWith('Lock up')
    expect(input.value).toBe('')
    rerender(<StepsEditor {...props({ onAdd: () => false })} />)
    await userEvent.type(input, 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Add step' }))
    expect(input.value).toBe('x')
  })
  it('suggest', async () => {
    const { rerender } = render(<StepsEditor {...props()} />)
    expect(screen.queryByRole('button', { name: /Gemini/ })).toBeNull()
    const onSuggest = vi.fn()
    rerender(<StepsEditor {...props({ onSuggest })} />)
    expect((screen.getByLabelText('Use the whole list') as HTMLInputElement).checked).toBe(false)
    await userEvent.click(screen.getByRole('button', { name: 'Suggest steps with Gemini' }))
    expect(onSuggest).toHaveBeenLastCalledWith(false)
    await userEvent.click(screen.getByLabelText('Use the whole list'))
    await userEvent.click(screen.getByRole('button', { name: 'Suggest steps with Gemini' }))
    expect(onSuggest).toHaveBeenLastCalledWith(true)
    rerender(<StepsEditor {...props({ onSuggest, suggesting: true })} />)
    expect((screen.getByRole('button', { name: 'Asking Gemini…' }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('step-order', async () => {
    const onMove = vi.fn()
    const onOrder = vi.fn()
    const { container } = render(<StepsEditor {...props({ onMove, onOrder })} />)
    expect(screen.queryByRole('button', { name: 'Move up: Pack bags' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Move down: Book taxi' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Move down: Pack bags' }))
    expect(onMove).toHaveBeenCalledWith('s1', 'down')
    await userEvent.click(screen.getByRole('button', { name: 'Move up: Book taxi' }))
    expect(onMove).toHaveBeenCalledWith('s2', 'up')
    const rows = Array.from(container.querySelectorAll('section.steps ul > li')) as HTMLElement[]
    fireEvent.dragStart(rows[0])
    fireEvent.dragOver(rows[1])
    expect(rows[1].className).toBe('drop-target')
    fireEvent.drop(rows[1])
    expect(onOrder).toHaveBeenCalledWith(['s2', 's1'])
  })
  it('step-order-off', () => {
    const { container } = render(<StepsEditor {...props()} />)
    expect(screen.queryByRole('button', { name: /^Move/ })).toBeNull()
    expect(container.querySelector('li[draggable]')).toBeNull()
  })
  it('drag-without-buttons', () => {
    const onOrder = vi.fn()
    const { container } = render(<StepsEditor {...props({ onOrder })} />)
    expect(screen.queryByRole('button', { name: /^Move/ })).toBeNull()
    const rows = container.querySelectorAll('li')
    fireEvent.dragStart(rows[0])
    fireEvent.dragOver(rows[1])
    fireEvent.drop(rows[1])
    expect(onOrder).toHaveBeenCalledWith(['s2', 's1'])
  })
})
