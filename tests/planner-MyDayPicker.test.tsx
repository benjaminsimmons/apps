// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MyDayPicker } from '../src/planner/MyDayPicker.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const data = (extras = true) => {
  const d = sampleData([sampleTask('a', 'shop', { title: 'Milk', due: '2027-03-03' }), sampleTask('b', 'tasks', { title: 'Ring the bank', priority: 'high' }), sampleTask('c', 'tasks', { title: 'Run', due: '2027-03-02' })])
  d.settings = { ...d.settings, extras }
  return d
}
const rows = () => Array.from(document.querySelectorAll('li.pick-row .pick-title')).map((e) => [e.firstChild?.textContent, e.querySelector('.pick-facts')?.textContent])
const openIt = () => userEvent.click(screen.getByRole('button', { name: 'Add tasks from your lists' }))

describe('MyDayPicker', () => {
  it('closed', async () => {
    const { container } = render(<MyDayPicker data={data()} today="2027-03-02" onAdd={() => true} />)
    expect(screen.queryByLabelText('Find a task')).toBeNull()
    await openIt()
    expect(container.querySelector('section.day-picker')).not.toBeNull()
    expect(rows()).toEqual([['Ring the bank', 'Tasks'], ['Milk', 'Shopping · Tomorrow']])
    await userEvent.type(screen.getByLabelText('Find a task'), 'milk')
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    await openIt()
    expect(rows()).toHaveLength(2)
  })
  it('find', async () => {
    render(<MyDayPicker data={data()} today="2027-03-02" onAdd={() => true} />)
    await openIt()
    await userEvent.type(screen.getByLabelText('Find a task'), 'bank')
    expect(rows().map((r) => r[0])).toEqual(['Ring the bank'])
    await userEvent.clear(screen.getByLabelText('Find a task'))
    const show = screen.getByLabelText('Show') as HTMLSelectElement
    expect(Array.from(show.options).map((o) => o.textContent)).toEqual(['All', 'Starred', 'High priority', 'Overdue', 'Next 7 days', 'No due date'])
    await userEvent.selectOptions(show, 'high')
    expect(rows().map((r) => r[0])).toEqual(['Ring the bank'])
    await userEvent.selectOptions(show, 'starred')
    expect(screen.getByText('No tasks match.')).toBeTruthy()
  })
  it('add', async () => {
    const onAdd = vi.fn(() => true)
    render(<MyDayPicker data={data(false)} today="2027-03-02" onAdd={onAdd} />)
    await openIt()
    expect(screen.queryByRole('option', { name: 'High priority' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Add to My Day: Milk' }))
    expect(onAdd).toHaveBeenCalledWith('a')
    expect(screen.getByRole('status').textContent).toBe('Added to My Day: Milk')
  })
})
