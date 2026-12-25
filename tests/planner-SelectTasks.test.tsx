// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SelectTasks, type SelectTasksProps } from '../src/planner/SelectTasks.tsx'
import type { CustomField, FocusPlan } from '../src/planner/types.ts'
import { sampleData, sampleTask, T0 } from './planner-fixtures.ts'

afterEach(cleanup)

// "Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks".
const lists = sampleData().lists
const props = (extra: Partial<SelectTasksProps> = {}): SelectTasksProps => ({
  list: lists[1], lists, tasks: [sampleTask('a', 'shop', { title: 'Milk' }), sampleTask('b', 'shop', { title: 'Bread' }), sampleTask('c', 'shop', { title: 'Tea' })],
  onComplete: vi.fn(() => true), onMove: vi.fn(() => true), onDelete: vi.fn(() => true), onDone: vi.fn(), ...extra,
})
const plans: FocusPlan[] = [{ id: 'p', name: 'Pantry', goal: '', start: '2027-01-01', end: '2027-04-01', finished: false, updatedAt: T0.toISOString() }]
const customFields: CustomField[] = [{ id: 'sup', name: 'Supplier', type: 'choice', options: ['Acme', 'Bunnings'], updatedAt: T0.toISOString() }]
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement
const pick = (title: string) => userEvent.click(button('Select: ' + title))
const shown = () => Array.from(document.querySelectorAll('.sprint-pick-list .sprint-pick-title')).map((e) => e.textContent)
const options = (label: string) => Array.from((screen.getByLabelText(label) as HTMLSelectElement).options).map((o) => o.textContent)
const status = () => screen.getByRole('status').textContent

describe('SelectTasks', () => {
  it('pick-list: the tasks start under Not decided, with the three filters and their counts, and no tick boxes', () => {
    const { container } = render(<SelectTasks {...props()} />)
    expect(container.querySelector('section.task-view > h1#view-title')?.textContent).toBe('Shopping')
    expect(button('Not decided 3').getAttribute('aria-pressed')).toBe('true')
    expect([button('Selected 0'), button('Not selected 0')].map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false'])
    expect(shown()).toEqual(['Milk', 'Bread', 'Tea'])
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    expect(status()).toBe('0 tasks selected')
    expect([button('Complete').disabled, button('Move').disabled, button('Delete').disabled]).toEqual([true, true, true])
  })
  it('moves: Select, Leave out and Back to not decided move one task between the filters, and the count of selected tasks follows', async () => {
    render(<SelectTasks {...props()} />)
    await pick('Bread')
    expect(status()).toBe('1 task selected')
    expect(shown()).toEqual(['Milk', 'Tea'])
    await userEvent.click(button('Leave out: Tea'))
    expect(shown()).toEqual(['Milk'])
    expect(button('Not selected 1')).toBeTruthy()
    await userEvent.click(button('Selected 1'))
    expect(shown()).toEqual(['Bread'])
    await userEvent.click(button('Back to not decided: Bread'))
    expect(screen.getByText('No tasks here.')).toBeTruthy()
    expect(status()).toBe('0 tasks selected')
  })
  it('tools: Select all selects every task not decided, leaving Not selected alone; Select none puts the selected ones back', async () => {
    render(<SelectTasks {...props()} />)
    await userEvent.click(button('Leave out: Milk'))
    await userEvent.click(button('Select all'))
    expect(status()).toBe('2 tasks selected')
    expect(screen.getByText('Nothing left to decide.')).toBeTruthy()
    expect(button('Not selected 1')).toBeTruthy()
    await userEvent.click(button('Select none'))
    expect(status()).toBe('0 tasks selected')
    expect(button('Not decided 2')).toBeTruthy()
  })
  it('complete', async () => {
    const p = props()
    render(<SelectTasks {...p} />)
    await pick('Tea')
    await pick('Milk')
    await userEvent.click(button('Complete'))
    expect(p.onComplete).toHaveBeenCalledWith(['a', 'c'])
    expect(p.onDone).toHaveBeenCalledTimes(1)
  })
  it('move', async () => {
    const p = props({ onMove: vi.fn(() => false) })
    render(<SelectTasks {...p} />)
    await pick('Milk')
    expect(options('Move to')).toEqual(['Move to a list', 'Tasks'])
    expect(button('Move').disabled).toBe(true)
    await userEvent.selectOptions(screen.getByLabelText('Move to'), 'tasks')
    await userEvent.click(button('Move'))
    expect(p.onMove).toHaveBeenCalledWith(['a'], 'tasks')
    expect(p.onDone).not.toHaveBeenCalled()
  })
  it('delete-asks', async () => {
    const p = props()
    render(<SelectTasks {...p} />)
    await pick('Milk')
    await pick('Bread')
    await userEvent.click(button('Delete'))
    expect(p.onDelete).not.toHaveBeenCalled()
    expect(screen.getByText('Delete 2 tasks? This cannot be undone.')).toBeTruthy()
    await userEvent.click(button('Keep them'))
    await userEvent.click(button('Delete'))
    await userEvent.click(button('Yes, delete 2 tasks'))
    expect(p.onDelete).toHaveBeenCalledWith(['a', 'b'])
    expect(p.onDone).toHaveBeenCalledTimes(1)
  })
  it('my-day: with onChange and today, Add to My Day makes every selected task due today, then goes back', async () => {
    const p = props({ today: '2027-03-05', onChange: vi.fn(() => true) })
    render(<SelectTasks {...p} />)
    expect(button('Add to My Day').disabled).toBe(true)
    await pick('Milk')
    await pick('Tea')
    await userEvent.click(button('Add to My Day'))
    expect(p.onChange).toHaveBeenCalledWith(['a', 'c'], { due: '2027-03-05' })
    expect(p.onDone).toHaveBeenCalledTimes(1)
  })
  it('set-field: Set field makes the chosen change to every selected task, in the order shown, then goes back; it replaces Set priority, Add to plan and Set waiting', async () => {
    const p = props({ plans, customFields, onChange: vi.fn(() => true) })
    render(<SelectTasks {...p} />)
    expect(options('Field')).toEqual(['Choose a field', 'Due date', 'Starred', 'Waiting for you', 'Priority', 'Focus plan', 'Size', 'Supplier'])
    for (const old of ['Set priority', 'Add to plan', 'Set waiting']) expect(screen.queryByRole('button', { name: old })).toBeNull()
    await userEvent.selectOptions(screen.getByLabelText('Field'), 'Priority')
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'High')
    expect(button('Set field').disabled).toBe(true)
    await pick('Bread')
    await pick('Milk')
    await userEvent.click(button('Set field'))
    expect(p.onChange).toHaveBeenLastCalledWith(['a', 'b'], { priority: 'high' })
    await userEvent.selectOptions(screen.getByLabelText('Field'), 'Supplier')
    await userEvent.selectOptions(screen.getByLabelText('Supplier'), 'Acme')
    await userEvent.click(button('Set field'))
    expect(p.onChange).toHaveBeenLastCalledWith(['a', 'b'], { custom: { sup: 'Acme' } })
    await userEvent.selectOptions(screen.getByLabelText('Field'), 'Waiting for you')
    await userEvent.selectOptions(screen.getByLabelText('Waiting for you'), 'Nothing')
    await userEvent.click(button('Set field'))
    expect(p.onChange).toHaveBeenLastCalledWith(['a', 'b'], { waiting: null })
    expect(p.onDone).toHaveBeenCalledTimes(3)
  })
  it('set-field: a change that did not work stays on the page', async () => {
    const p = props({ onChange: vi.fn(() => false) })
    render(<SelectTasks {...p} />)
    await pick('Tea')
    await userEvent.selectOptions(screen.getByLabelText('Field'), 'Starred')
    await userEvent.selectOptions(screen.getByLabelText('Starred'), 'Starred')
    await userEvent.click(button('Set field'))
    expect(p.onChange).toHaveBeenCalledWith(['c'], { important: true })
    expect(p.onDone).not.toHaveBeenCalled()
  })
  it('set-field-extras: without the planning extras Set field offers Due date, Starred and Waiting for you; without onChange there is no Set field and no Add to My Day', () => {
    const { unmount } = render(<SelectTasks {...props({ today: '2027-03-05', onChange: vi.fn(() => true) })} />)
    expect(options('Field')).toEqual(['Choose a field', 'Due date', 'Starred', 'Waiting for you'])
    unmount()
    render(<SelectTasks {...props()} />)
    expect(screen.queryByLabelText('Field')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Set field' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add to My Day' })).toBeNull()
  })
  it('titled: without a list the page takes its title, shows what it is given above the tasks, and can move to every list', () => {
    const p = props({ list: undefined, title: 'Select search results', children: <p>Filters here</p> })
    const { container } = render(<SelectTasks {...p} />)
    expect(container.querySelector('h1#view-title')?.textContent).toBe('Select search results')
    expect(screen.getByText('Filters here')).toBeTruthy()
    expect(options('Move to')).toEqual(['Move to a list', 'Tasks', 'Shopping'])
  })
  it('cancel', async () => {
    const p = props({ tasks: [], lists: [lists[1]] })
    render(<SelectTasks {...p} />)
    expect(screen.getByText('No tasks to select.')).toBeTruthy()
    expect(screen.queryByRole('group', { name: 'Filter' })).toBeNull()
    expect(screen.queryByLabelText('Move to')).toBeNull()
    await userEvent.click(button('Cancel'))
    expect(p.onDone).toHaveBeenCalledTimes(1)
  })
})
