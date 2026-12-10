// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TodoList, type TodoListProps } from '../src/trip/TodoList.tsx'
import { sampleTodo } from './trip-fixtures.ts'

const todos = [sampleTodo('t1', 'lis'), sampleTodo('t2', 'lis', { title: 'Renew travel insurance', done: true })]
const props = (extra: Partial<TodoListProps> = {}): TodoListProps => ({ todos, onAdd: vi.fn(() => true), onToggle: vi.fn(), onDelete: vi.fn(), ...extra })

describe('TodoList', () => {
  it('section', () => {
    const { container } = render(<TodoList {...props()} />)
    expect(container.querySelector('section.todos')?.getAttribute('aria-labelledby')).toBe('todo-title')
    expect(screen.getByRole('heading', { level: 2, name: 'To do' }).id).toBe('todo-title')
  })
  it('add', async () => {
    const p = props()
    const { rerender } = render(<TodoList {...p} />)
    const box = screen.getByLabelText('New to-do') as HTMLInputElement
    await userEvent.type(box, 'Pack adapters')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(p.onAdd).toHaveBeenCalledWith('Pack adapters')
    expect(box.value).toBe('')
    rerender(<TodoList {...props({ onAdd: vi.fn(() => false) })} />)
    await userEvent.type(box, 'x{Enter}')
    expect(box.value).toBe('x')
  })
  it('empty', () => {
    render(<TodoList {...props({ todos: [] })} />)
    expect(screen.getByText('Nothing to do yet. Add things like ordering currency or renewing a passport.').className).toBe('empty')
  })
  it('items', async () => {
    const p = props()
    render(<TodoList {...p} />)
    const first = screen.getByLabelText('Order euros') as HTMLInputElement
    expect(first.checked).toBe(false)
    expect((screen.getByLabelText('Renew travel insurance') as HTMLInputElement).checked).toBe(true)
    expect(screen.getByText('Renew travel insurance').className).toBe('done')
    expect(screen.getByText('Order euros').className).toBe('')
    await userEvent.click(first)
    expect(p.onToggle).toHaveBeenCalledWith('t1')
    const del = screen.getByRole('button', { name: 'Delete Order euros' })
    expect(del.className).toBe('secondary')
    await userEvent.click(del)
    expect(p.onDelete).toHaveBeenCalledWith('t1')
  })
})
