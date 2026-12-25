// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TaskRow, type TaskRowProps } from '../src/planner/TaskRow.tsx'
import { sampleTask } from './planner-fixtures.ts'

const props = (extra: Partial<TaskRowProps> = {}): TaskRowProps => ({
  task: sampleTask('t1', 'tasks', { title: 'Pay rent' }), listName: null, today: '2027-03-02', selected: false,
  onToggle: vi.fn(), onImportant: vi.fn(), onOpen: vi.fn(), ...extra,
})

describe('TaskRow', () => {
  it('row', () => {
    const { container, rerender } = render(<ul><TaskRow {...props()} /></ul>)
    expect(container.querySelector('li')?.className).toBe('task')
    rerender(<ul><TaskRow {...props({ selected: true, task: sampleTask('t1', 'tasks', { done: true }) })} /></ul>)
    expect(container.querySelector('li')?.className).toBe('task done selected')
    rerender(<ul><TaskRow {...props({ selected: true })} /></ul>)
    expect(container.querySelector('li')?.className).toBe('task selected')
    rerender(<ul><TaskRow {...props({ task: sampleTask('t1', 'tasks', { done: true }) })} /></ul>)
    expect(container.querySelector('li')?.className).toBe('task done')
  })
  it('priority: with onPriority the row has a Priority drop-down showing the task priority, and choosing calls it', async () => {
    const onPriority = vi.fn()
    const { container, rerender } = render(<ul><TaskRow {...props()} /></ul>)
    expect(screen.queryByLabelText('Priority: Pay rent')).toBeNull()
    rerender(<ul><TaskRow {...props({ onPriority, task: sampleTask('t1', 'tasks', { title: 'Pay rent', priority: 'medium' }) })} /></ul>)
    const select = screen.getByLabelText('Priority: Pay rent') as HTMLSelectElement
    expect(container.querySelector('.meta select.row-priority')).toBe(select)
    expect(Array.from(select.options).map((o) => [o.value, o.textContent])).toEqual([['', 'No priority'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']])
    expect(select.value).toBe('medium')
    await userEvent.selectOptions(select, 'High')
    await userEvent.selectOptions(select, 'No priority')
    expect(onPriority.mock.calls).toEqual([['t1', 'high'], ['t1', '']])
  })
  it('tick', async () => {
    const p = props()
    render(<ul><TaskRow {...p} /></ul>)
    const box = screen.getByRole('checkbox', { name: 'Complete: Pay rent' }) as HTMLInputElement
    expect(box.checked).toBe(false)
    await userEvent.click(box)
    expect(p.onToggle).toHaveBeenCalledWith('t1')
  })
  it('title', async () => {
    const p = props()
    render(<ul><TaskRow {...p} /></ul>)
    const b = screen.getByRole('button', { name: 'Pay rent' })
    expect(b.className).toBe('title')
    await userEvent.click(b)
    expect(p.onOpen).toHaveBeenCalledWith('t1')
  })
  it('facts', () => {
    const { container, rerender } = render(<ul><TaskRow {...props()} /></ul>)
    expect(container.querySelector('.meta')).toBeNull()
    const task = sampleTask('t1', 'tasks', {
      title: 'Pay rent', myDay: '2027-03-02', due: '2027-03-01', repeat: 'weekly', remind: '2027-03-01T09:00',
      steps: [{ id: 'a', title: 'a', done: true }, { id: 'b', title: 'b', done: false }, { id: 'c', title: 'c', done: false }],
    })
    rerender(<ul><TaskRow {...props({ task, listName: 'Home' })} /></ul>)
    expect(container.querySelector('.meta')?.textContent).toBe('Home · Yesterday · 1 of 3 steps · Repeats · Reminder')
    expect(container.querySelector('.due')?.className).toBe('due overdue')
    const repeat = container.querySelector('.meta > span.repeat')
    expect(repeat?.textContent).toBe('Repeats')
    expect(repeat?.firstElementChild?.tagName.toLowerCase()).toBe('svg')
    expect(repeat?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    rerender(<ul><TaskRow {...props({ task: { ...task, done: true } })} /></ul>)
    expect(container.querySelector('.due')?.className).toBe('due')
    rerender(<ul><TaskRow {...props({ task: { ...task, estimate: 'M', tokenEstimate: 200000, tokensActual: 180000 } })} /></ul>)
    expect(container.querySelector('.meta')?.textContent).toBe('Yesterday · 1 of 3 steps · Repeats · Reminder · Size M · 180k of 200k tokens')
  })
  it('star', async () => {
    const p = props()
    const { rerender } = render(<ul><TaskRow {...p} /></ul>)
    const star = screen.getByRole('button', { name: 'Important: Pay rent' })
    expect(star.getAttribute('aria-pressed')).toBe('false')
    expect(star.textContent).toBe('☆')
    await userEvent.click(star)
    expect(p.onImportant).toHaveBeenCalledWith('t1')
    rerender(<ul><TaskRow {...props({ task: sampleTask('t1', 'tasks', { title: 'Pay rent', important: true }) })} /></ul>)
    expect(screen.getByRole('button', { name: 'Important: Pay rent' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Important: Pay rent' }).textContent).toBe('★')
  })
  it('move-buttons', async () => {
    const up = vi.fn()
    const title = props().task.title
    const { container, rerender } = render(<ul><TaskRow {...props({ moved: true, onMoveUp: up, onMoveDown: null })} /></ul>)
    expect(container.querySelector('li')?.className).toBe('task moved')
    expect(screen.getByRole('button', { name: /^Important/ })).toBeTruthy()
    const slots = container.querySelector('.reorder')?.children ?? []
    expect(Array.from(slots).map((e) => e.className)).toEqual(['move', 'move-gap'])
    const button = screen.getByRole('button', { name: 'Move up: ' + title })
    expect(button.querySelector('svg')).toBeTruthy()
    expect((screen.getByRole('checkbox') as HTMLInputElement).disabled).toBe(false)
    expect((screen.getByRole('button', { name: title }) as HTMLButtonElement).disabled).toBe(false)
    await userEvent.click(button)
    expect(up).toHaveBeenCalledTimes(1)
    rerender(<ul><TaskRow {...props()} /></ul>)
    expect(container.querySelector('.reorder')).toBeNull()
  })

  it('drag', () => {
    const onDragStart = vi.fn()
    const dragProps = { draggable: true as const, onDragStart, onDragOver: vi.fn(), onDrop: vi.fn(), onDragEnd: vi.fn() }
    const { container } = render(<ul><TaskRow {...props({ dragProps, dropTarget: true })} /></ul>)
    const li = container.querySelector('li') as HTMLElement
    expect(li.className).toBe('task drop-target')
    expect(li.getAttribute('draggable')).toBe('true')
    fireEvent.dragStart(li)
    expect(onDragStart).toHaveBeenCalledTimes(1)
  })
  it('custom-repeat', () => {
    const task = sampleTask('t1', 'tasks', { repeat: 'custom', repeatRule: { every: 2, unit: 'weeks', days: [1, 6, 7] } })
    const { container } = render(<ul><TaskRow {...props({ task })} /></ul>)
    const fact = container.querySelector('.meta > span.repeat')
    expect(fact?.textContent).toBe('Every 2 weeks on Mon, Sat, Sun')
    expect(fact?.firstElementChild?.tagName.toLowerCase()).toBe('svg')
  })
  it('layout-facts: given facts, the row shows them in their order in place of its usual facts, a passed due date marked', () => {
    const task = sampleTask('t1', 'tasks', { due: '2027-03-01', remind: '2027-03-01T09:00' })
    const facts = [{ field: 'custom:s' as const, label: 'Supplier', text: 'Acme' }, { field: 'due' as const, label: 'Due date', text: 'Mon, 1 Mar', overdue: true }]
    const { container } = render(<ul><TaskRow {...props({ task, facts })} /></ul>)
    expect(container.querySelector('.meta')?.textContent).toBe('Supplier: Acme · Due date: Mon, 1 Mar')
    expect(container.querySelector('.meta .due.overdue')?.textContent).toBe('Due date: Mon, 1 Mar')
  })
  it('waiting: a task waiting for Ben says what for, first among its facts', () => {
    const { container } = render(<ul><TaskRow {...props({ listName: 'Home', task: sampleTask('t1', 'tasks', { waiting: 'build' }) })} /></ul>)
    expect(container.querySelector('.meta')?.firstElementChild?.textContent).toBe('Build to check')
  })
  it('plan-name', () => {
    const { container, rerender } = render(<ul><TaskRow {...props({ planName: 'Spring clean' })} /></ul>)
    expect(container.querySelector('.meta > .plan-name')?.textContent).toBe('Spring clean')
    rerender(<ul><TaskRow {...props({ planName: 'Spring clean', listName: 'Home' })} /></ul>)
    expect(container.querySelector('.meta')?.lastElementChild?.className).toBe('plan-name')
    rerender(<ul><TaskRow {...props({ planName: null })} /></ul>)
    expect(container.querySelector('.meta')).toBeNull()
  })
})
