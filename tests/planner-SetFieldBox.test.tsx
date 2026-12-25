// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SetFieldBox } from '../src/planner/SetFieldBox.tsx'
import { setFields } from '../src/planner/setField.ts'
import type { TaskChanges } from '../src/planner/tasks.ts'
import { T0 } from './planner-fixtures.ts'

afterEach(cleanup)

// "Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks".
const at = T0.toISOString()
const fields = setFields(
  [{ id: 'p', name: 'Pantry', goal: '', start: '2027-01-01', end: '2027-04-01', finished: false, updatedAt: at }],
  [{ id: 'cost', name: 'Cost', type: 'number', updatedAt: at }],
)
const setup = (disabled = false) => {
  const onSet = vi.fn<(changes: TaskChanges) => void>()
  render(<SetFieldBox fields={fields} disabled={disabled} onSet={onSet} />)
  return onSet
}
const button = () => screen.getByRole('button', { name: 'Set field' }) as HTMLButtonElement
const options = (label: string) => Array.from((screen.getByLabelText(label) as HTMLSelectElement).options).map((o) => o.textContent)
const chooseField = (label: string) => userEvent.selectOptions(screen.getByLabelText('Field'), label)

describe('planner SetFieldBox', () => {
  it('field: a Field drop-down of every field after Choose a field; nothing more shows, and Set field is off until one is chosen', () => {
    setup()
    expect(options('Field')).toEqual(['Choose a field', 'Due date', 'Starred', 'Waiting for you', 'Priority', 'Focus plan', 'Size', 'Cost'])
    expect(screen.getByLabelText('Field').closest('span')?.className).toBe('select-move')
    expect(screen.queryByLabelText('Priority')).toBeNull()
    expect(button().disabled).toBe(true)
  })
  it('choice: a drop-down field shows its options after Choose a value; Set field is off until one is chosen, and an option that clears is told apart from no choice', async () => {
    const onSet = setup()
    await chooseField('Priority')
    expect(options('Priority')).toEqual(['Choose a value', 'High', 'Medium', 'Low', 'No priority'])
    expect(button().disabled).toBe(true)
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'No priority')
    expect(button().disabled).toBe(false)
    await userEvent.click(button())
    expect(onSet).toHaveBeenLastCalledWith({ priority: '' })
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'High')
    await userEvent.click(button())
    expect(onSet).toHaveBeenLastCalledWith({ priority: 'high' })
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'Choose a value')
    expect(button().disabled).toBe(true)
  })
  it('box: a date field shows a date box and a number field a text box for numbers, each with the hint; a blank box clears the field', async () => {
    const onSet = setup()
    await chooseField('Due date')
    const date = screen.getByLabelText('Due date') as HTMLInputElement
    expect(date.type).toBe('date')
    expect(['required', 'min', 'max', 'pattern'].some((a) => date.hasAttribute(a))).toBe(false)
    expect(screen.getByText('Leave it blank to clear it.').className).toBe('hint')
    expect(button().disabled).toBe(false)
    await userEvent.click(button())
    expect(onSet).toHaveBeenLastCalledWith({ due: null })
    fireEvent.change(date, { target: { value: '2027-03-09' } })
    await userEvent.click(button())
    expect(onSet).toHaveBeenLastCalledWith({ due: '2027-03-09' })
    await chooseField('Cost')
    const cost = screen.getByLabelText('Cost') as HTMLInputElement
    expect([cost.type, cost.getAttribute('inputmode'), cost.value]).toEqual(['text', 'decimal', ''])
    await userEvent.type(cost, '12.50')
    await userEvent.click(button())
    expect(onSet).toHaveBeenLastCalledWith({ custom: { cost: '12.50' } })
  })
  it('reset: choosing another field clears the value chosen', async () => {
    setup()
    await chooseField('Priority')
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'High')
    await chooseField('Starred')
    expect(screen.getByLabelText('Starred')).toHaveProperty('value', '')
    expect(button().disabled).toBe(true)
  })
  it('disabled: while nothing is selected Set field stays off, whatever is chosen', async () => {
    setup(true)
    await chooseField('Due date')
    expect(button().disabled).toBe(true)
  })
})
