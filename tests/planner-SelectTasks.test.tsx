// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SelectTasks, type SelectTasksProps } from '../src/planner/SelectTasks.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const lists = sampleData().lists
const props = (extra: Partial<SelectTasksProps> = {}): SelectTasksProps => ({
  list: lists[1], lists, tasks: [sampleTask('a', 'shop', { title: 'Milk' }), sampleTask('b', 'shop', { title: 'Bread' }), sampleTask('c', 'shop', { title: 'Tea' })],
  onComplete: vi.fn(() => true), onMove: vi.fn(() => true), onDelete: vi.fn(() => true), onDone: vi.fn(), ...extra,
})
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement
const tick = (name: string) => userEvent.click(screen.getByRole('checkbox', { name }))

describe('SelectTasks', () => {
  it('ticks', async () => {
    const { container } = render(<SelectTasks {...props()} />)
    expect(container.querySelector('section.task-view > h1#view-title')?.textContent).toBe('Shopping')
    expect([button('Complete').disabled, button('Move').disabled, button('Delete').disabled]).toEqual([true, true, true])
    await tick('Bread')
    expect(screen.getByRole('status').textContent).toBe('1 task selected')
    await userEvent.click(button('Select all'))
    expect(screen.getByRole('status').textContent).toBe('3 tasks selected')
    await userEvent.click(button('Select none'))
    expect(screen.getByRole('status').textContent).toBe('0 tasks selected')
  })
  it('complete', async () => {
    const p = props()
    render(<SelectTasks {...p} />)
    await tick('Tea')
    await tick('Milk')
    await userEvent.click(button('Complete'))
    expect(p.onComplete).toHaveBeenCalledWith(['a', 'c'])
    expect(p.onDone).toHaveBeenCalledTimes(1)
  })
  it('move', async () => {
    const p = props({ onMove: vi.fn(() => false) })
    render(<SelectTasks {...p} />)
    await tick('Milk')
    const to = screen.getByLabelText('Move to') as HTMLSelectElement
    expect(Array.from(to.options).map((o) => o.textContent)).toEqual(['Move to a list', 'Tasks'])
    expect(button('Move').disabled).toBe(true)
    await userEvent.selectOptions(to, 'tasks')
    await userEvent.click(button('Move'))
    expect(p.onMove).toHaveBeenCalledWith(['a'], 'tasks')
    expect(p.onDone).not.toHaveBeenCalled()
  })
  it('delete-asks', async () => {
    const p = props()
    render(<SelectTasks {...p} />)
    await tick('Milk')
    await tick('Bread')
    await userEvent.click(button('Delete'))
    expect(p.onDelete).not.toHaveBeenCalled()
    expect(screen.getByText('Delete 2 tasks? This cannot be undone.')).toBeTruthy()
    await userEvent.click(button('Keep them'))
    await userEvent.click(button('Delete'))
    await userEvent.click(button('Yes, delete 2 tasks'))
    expect(p.onDelete).toHaveBeenCalledWith(['a', 'b'])
    expect(p.onDone).toHaveBeenCalledTimes(1)
  })
  it('bulk-more: Add to My Day, Set priority and Add to plan change every ticked task, then go back', async () => {
    const plans = [{ id: 'p', name: 'Pantry', goal: '', start: '2027-01-01', end: '2027-04-01', finished: false, updatedAt: '2020-01-01T00:00:00.000Z' }]
    const p = props({ plans, today: '2027-03-05', onChange: vi.fn(() => true) })
    render(<SelectTasks {...p} />)
    expect([button('Add to My Day').disabled, button('Set priority').disabled, button('Add to plan').disabled]).toEqual([true, true, true])
    await tick('Milk')
    await tick('Tea')
    await userEvent.click(button('Add to My Day'))
    expect(p.onChange).toHaveBeenLastCalledWith(['a', 'c'], { due: '2027-03-05' })
    expect(button('Set priority').disabled).toBe(true)
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'High')
    await userEvent.click(button('Set priority'))
    expect(p.onChange).toHaveBeenLastCalledWith(['a', 'c'], { priority: 'high' })
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'No priority')
    await userEvent.click(button('Set priority'))
    expect(p.onChange).toHaveBeenLastCalledWith(['a', 'c'], { priority: '' })
    const plan = screen.getByLabelText('Focus plan') as HTMLSelectElement
    expect(Array.from(plan.options).map((o) => o.textContent)).toEqual(['Choose a Focus plan', 'Pantry'])
    await userEvent.selectOptions(plan, 'Pantry')
    await userEvent.click(button('Add to plan'))
    expect(p.onChange).toHaveBeenLastCalledWith(['a', 'c'], { focusId: 'p' })
    expect(p.onDone).toHaveBeenCalledTimes(4)
  })
  it('bulk-extras: without the planning extras only Add to My Day and Set waiting are added, and without onChange none of them', () => {
    const { unmount } = render(<SelectTasks {...props({ today: '2027-03-05', onChange: vi.fn(() => true) })} />)
    expect(screen.getByRole('button', { name: 'Add to My Day' })).toBeTruthy()
    expect(screen.getByLabelText('Waiting for you')).toBeTruthy()
    expect(screen.queryByLabelText('Priority')).toBeNull()
    expect(screen.queryByLabelText('Focus plan')).toBeNull()
    unmount()
    render(<SelectTasks {...props()} />)
    expect(screen.queryByRole('button', { name: 'Add to My Day' })).toBeNull()
    expect(screen.queryByLabelText('Waiting for you')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Set waiting' })).toBeNull()
  })
  it('waiting ("Planner: bulk set Waiting for you from search results"): Set waiting sets or clears Waiting for you on every ticked task, then goes back', async () => {
    const p = props({ list: undefined, title: 'Select search results', onChange: vi.fn(() => true) })
    render(<SelectTasks {...p} />)
    const box = screen.getByLabelText('Waiting for you') as HTMLSelectElement
    expect(Array.from(box.options).map((o) => o.textContent)).toEqual(['Choose what waits', 'Plan to approve', 'Build to check', 'Nothing'])
    expect(button('Set waiting').disabled).toBe(true)
    await userEvent.selectOptions(box, 'Build to check')
    expect(button('Set waiting').disabled).toBe(true)
    await tick('Milk')
    await tick('Bread')
    await userEvent.click(button('Set waiting'))
    expect(p.onChange).toHaveBeenLastCalledWith(['a', 'b'], { waiting: 'build' })
    await userEvent.selectOptions(box, 'Plan to approve')
    await userEvent.click(button('Set waiting'))
    expect(p.onChange).toHaveBeenLastCalledWith(['a', 'b'], { waiting: 'plan' })
    await userEvent.selectOptions(box, 'Nothing')
    await userEvent.click(button('Set waiting'))
    expect(p.onChange).toHaveBeenLastCalledWith(['a', 'b'], { waiting: null })
    expect(p.onDone).toHaveBeenCalledTimes(3)
    await userEvent.selectOptions(box, 'Choose what waits')
    expect(button('Set waiting').disabled).toBe(true)
  })
  it('waiting: a change that did not work stays on the page', async () => {
    const p = props({ onChange: vi.fn(() => false) })
    render(<SelectTasks {...p} />)
    await tick('Tea')
    await userEvent.selectOptions(screen.getByLabelText('Waiting for you'), 'Plan to approve')
    await userEvent.click(button('Set waiting'))
    expect(p.onChange).toHaveBeenCalledWith(['c'], { waiting: 'plan' })
    expect(p.onDone).not.toHaveBeenCalled()
  })
  it('titled: without a list the page takes its title, shows what it is given above the tasks, and can move to every list', async () => {
    const p = props({ list: undefined, title: 'Select search results', children: <p>Filters here</p> })
    const { container } = render(<SelectTasks {...p} />)
    expect(container.querySelector('h1#view-title')?.textContent).toBe('Select search results')
    expect(screen.getByText('Filters here')).toBeTruthy()
    const to = screen.getByLabelText('Move to') as HTMLSelectElement
    expect(Array.from(to.options).map((o) => o.textContent)).toEqual(['Move to a list', 'Tasks', 'Shopping'])
  })
  it('cancel', async () => {
    const p = props({ tasks: [], lists: [lists[1]] })
    render(<SelectTasks {...p} />)
    expect(screen.getByText('No tasks to select.')).toBeTruthy()
    expect(screen.queryByLabelText('Move to')).toBeNull()
    await userEvent.click(button('Cancel'))
    expect(p.onDone).toHaveBeenCalledTimes(1)
  })
})
