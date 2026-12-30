// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AddTask } from '../src/planner/AddTask.tsx'
import type { AddNew } from '../src/planner/addWords.ts'
import { addDays, todayString } from '../src/shared/dates.ts'
import type { Listener } from '../src/shared/speech.ts'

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
  it('date-in-words', async () => {
    const onAdd = vi.fn<AddNew>(() => true)
    render(<AddTask onAdd={onAdd} />)
    const box = screen.getByLabelText('Add a task')
    await userEvent.type(box, 'Call the dentist tomorrow 3pm')
    expect(screen.getByRole('status').textContent).toBe('Due tomorrow, reminder 15:00')
    await userEvent.type(box, '{Enter}')
    const tomorrow = addDays(todayString(), 1)
    expect(onAdd).toHaveBeenLastCalledWith('Call the dentist', 'none', { due: tomorrow, remind: tomorrow + 'T15:00' })
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('keep-the-words', async () => {
    const onAdd = vi.fn<AddNew>(() => true)
    render(<AddTask onAdd={onAdd} />)
    const box = screen.getByLabelText('Add a task')
    await userEvent.type(box, 'Watch The Day After Tomorrow')
    await userEvent.click(screen.getByRole('button', { name: 'Keep the words as typed' }))
    expect(screen.queryByRole('status')).toBeNull()
    expect(document.activeElement, 'typing can carry on').toBe(box)
    await userEvent.type(box, '{Enter}')
    expect(onAdd).toHaveBeenLastCalledWith('Watch The Day After Tomorrow', 'none')
    await userEvent.type(box, 'Bins tomorrow')
    expect(screen.getByRole('status'), 'the next task is read again').toBeTruthy()
  })
  it('speak', async () => {
    const onAdd = vi.fn<AddNew>(() => true)
    const heard: ((text: string) => void)[] = []
    const ends: (() => void)[] = []
    const listener: Listener = { start: (onText, _onError, onEnd) => { heard.push(onText); ends.push(onEnd) }, stop: vi.fn() }
    render(<AddTask onAdd={onAdd} listener={listener} />)
    await userEvent.click(screen.getByRole('button', { name: 'Speak tasks' }))
    expect(screen.getByRole('button', { name: 'Stop listening' }).className, 'not grey, so it does not look switched off').toBe('')
    act(() => { heard[0]('buy bread and milk tomorrow next task ring Sam next task um'); ends[0]() })
    expect((screen.getByLabelText('Task 1 heard') as HTMLInputElement).value).toBe('Buy bread and milk tomorrow')
    expect(onAdd, 'nothing is added until it is checked').not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Leave out task 3' }))
    await userEvent.type(screen.getByLabelText('Task 2 heard'), ' Smith')
    await userEvent.click(screen.getByRole('button', { name: 'Add these 2 tasks' }))
    expect(onAdd.mock.calls).toEqual([['Buy bread and milk', 'none', { due: addDays(todayString(), 1) }], ['Ring Sam Smith', 'none']])
    expect(screen.queryByLabelText('Tasks heard')).toBeNull()
  })
  it('speak-keep-words-and-failures', async () => {
    const onAdd = vi.fn<AddNew>((title) => title !== 'Too long')
    let hear: (text: string) => void = () => undefined
    const stop = vi.fn()
    const listener: Listener = { start: (onText, _onError, onEnd) => { hear = (t) => { onText(t); onEnd() } }, stop }
    const { unmount } = render(<AddTask onAdd={onAdd} listener={listener} />)
    await userEvent.click(screen.getByRole('button', { name: 'Speak tasks' }))
    act(() => hear('read USA today next task too long'))
    await userEvent.click(screen.getByRole('button', { name: 'Keep the words of task 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add these 2 tasks' }))
    expect(onAdd.mock.calls).toEqual([['Read USA today', 'none'], ['Too long', 'none']])
    expect((screen.getByLabelText('Task 1 heard') as HTMLInputElement).value, 'the one not added stays').toBe('Too long')
    expect(screen.getByRole('alert').textContent).toBe('Not added yet. A task name can have up to 200 characters.')
    stop.mockClear()
    unmount()
    expect(stop, 'leaving the page turns the microphone off').toHaveBeenCalled()
  })
  it('speak-cannot-start', async () => {
    render(<AddTask onAdd={() => true} listener={{ start: () => { throw new Error('busy') }, stop: () => undefined }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Speak tasks' }))
    expect(screen.getByRole('alert').textContent).toBe('Listening stopped. Try again, or type instead.')
    expect(screen.getByRole('button', { name: 'Speak tasks' })).toBeTruthy()
  })
  it('cannot-listen', () => {
    render(<AddTask onAdd={() => true} listener={null} />)
    expect(screen.queryByRole('button', { name: 'Speak tasks' })).toBeNull()
  })
})
