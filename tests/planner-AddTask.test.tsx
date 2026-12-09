// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AddTask } from '../src/planner/AddTask.tsx'

describe('AddTask', () => {
  it('form', () => {
    render(<AddTask onAdd={() => true} />)
    const input = screen.getByLabelText('Add a task')
    expect(input.getAttribute('id')).toBe('add-task')
    expect(input.hasAttribute('required')).toBe(false)
    expect(screen.getByRole('button', { name: 'Add' }).getAttribute('type')).toBe('submit')
  })
  it('submit', async () => {
    const onAdd = vi.fn(() => true)
    render(<AddTask onAdd={onAdd} />)
    await userEvent.type(screen.getByLabelText('Add a task'), ' Buy milk {Enter}')
    expect(onAdd).toHaveBeenCalledWith(' Buy milk ')
    await userEvent.type(screen.getByLabelText('Add a task'), 'Bread')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(onAdd).toHaveBeenLastCalledWith('Bread')
  })
  it('clear-on-success', async () => {
    const { rerender } = render(<AddTask onAdd={() => true} />)
    const input = screen.getByLabelText('Add a task') as HTMLInputElement
    await userEvent.type(input, 'Milk{Enter}')
    expect(input.value).toBe('')
    rerender(<AddTask onAdd={() => false} />)
    await userEvent.type(input, 'Bad{Enter}')
    expect(input.value).toBe('Bad')
  })
})
