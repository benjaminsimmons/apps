// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AddTask } from '../src/planner/AddTask.tsx'

describe('AddTask', () => {
  it('form', () => {
    const { container } = render(<AddTask onAdd={() => true} />)
    const input = screen.getByLabelText('Add a task')
    expect(input.getAttribute('id')).toBe('add-task')
    expect(input.hasAttribute('required')).toBe(false)
    expect(screen.getByLabelText('Repeat').getAttribute('id')).toBe('add-repeat')
    expect(screen.getByRole('button', { name: 'Add' }).getAttribute('type')).toBe('submit')
    expect(container.querySelector('form.add-task > div.field.grow > textarea#add-task.title-box')).toBeTruthy()
    expect(container.querySelector('form.add-task > div.field > select#add-repeat')).toBeTruthy()
    expect(container.querySelector('form.add-task > button[type="submit"]')).toBeTruthy()
  })
  it('repeat-options', () => {
    render(<AddTask onAdd={() => true} />)
    const select = screen.getByLabelText('Repeat') as HTMLSelectElement
    expect(Array.from(select.options).map((o) => [o.value, o.text])).toEqual([
      ['none', 'Never'], ['daily', 'Daily'], ['weekdays', 'Weekdays'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['yearly', 'Yearly'],
    ])
    expect(select.value).toBe('none')
  })
  it('submit', async () => {
    const onAdd = vi.fn(() => true)
    render(<AddTask onAdd={onAdd} />)
    await userEvent.type(screen.getByLabelText('Add a task'), ' Buy milk {Enter}')
    expect(onAdd).toHaveBeenCalledWith(' Buy milk ', 'none')
    await userEvent.type(screen.getByLabelText('Add a task'), 'Bins')
    await userEvent.selectOptions(screen.getByLabelText('Repeat'), 'weekly')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(onAdd).toHaveBeenLastCalledWith('Bins', 'weekly')
  })
  it('clear-on-success', async () => {
    const { rerender } = render(<AddTask onAdd={() => true} />)
    const input = screen.getByLabelText('Add a task') as HTMLInputElement
    const select = screen.getByLabelText('Repeat') as HTMLSelectElement
    await userEvent.type(input, 'Milk')
    await userEvent.selectOptions(select, 'daily')
    await userEvent.type(input, '{Enter}')
    expect(input.value).toBe('')
    expect(select.value).toBe('none')
    rerender(<AddTask onAdd={() => false} />)
    await userEvent.type(input, 'Bad')
    await userEvent.selectOptions(select, 'monthly')
    await userEvent.type(input, '{Enter}')
    expect(input.value).toBe('Bad')
    expect(select.value).toBe('monthly')
  })
  it('enter-adds', async () => {
    const onAdd = vi.fn(() => true)
    render(<AddTask onAdd={onAdd} />)
    await userEvent.type(screen.getByLabelText('Add a task'), 'A long title{Enter}')
    expect(onAdd).toHaveBeenCalledWith('A long title', 'none')
    expect((screen.getByLabelText('Add a task') as HTMLTextAreaElement).value).toBe('')
  })
})
