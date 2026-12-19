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
  it('cancel', async () => {
    const p = props({ tasks: [], lists: [lists[1]] })
    render(<SelectTasks {...p} />)
    expect(screen.getByText('No tasks to select.')).toBeTruthy()
    expect(screen.queryByLabelText('Move to')).toBeNull()
    await userEvent.click(button('Cancel'))
    expect(p.onDone).toHaveBeenCalledTimes(1)
  })
})
