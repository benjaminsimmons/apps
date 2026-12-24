// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ListPage, type ListPageProps } from '../src/planner/ListPage.tsx'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

const done = { done: true, completedAt: '2027-03-04T10:00:00.000Z' }
const start = (): PlannerData => sampleData([
  sampleTask('a', 'shop', { title: 'Milk', rank: 1, due: '2027-03-01' }),
  sampleTask('b', 'shop', { title: 'Bread', rank: 2 }),
  sampleTask('c', 'shop', { title: 'Eggs', rank: 3, due: '2027-03-05', ...done }),
  sampleTask('d', 'tasks', { title: 'Call Ann', ...done }),
])
function Page({ from, ...rest }: { from: PlannerData } & Partial<ListPageProps>) {
  const { data, actions } = usePageData(from)
  return <ListPage data={data} today="2027-03-05" listId="shop" selecting={false} selectedId={null} actions={actions} go={() => undefined} onOpen={() => undefined} {...rest} />
}
const titles = () => Array.from(document.querySelectorAll('ul.tasks .title')).map((e) => e.textContent)
const completed = () => document.querySelector('details.completed summary')?.textContent ?? null
const hideSwitch = () => screen.getByRole('switch', { name: 'Hide completed tasks' })
const options = (label: string) => Array.from((screen.getByLabelText(label) as HTMLSelectElement).options).map((o) => o.textContent)

describe('ListPage: hide completed tasks', () => {
  it('hide-done: the switch leaves the done tasks and the Completed section out, and the list keeps it on this device', async () => {
    localStorage.clear()
    const first = render(<Page from={start()} />)
    expect(titles()).toEqual(['Milk', 'Bread', 'Eggs'])
    expect(completed()).toBe('Completed (1)')
    expect(hideSwitch()).toHaveProperty('checked', false)
    await userEvent.click(hideSwitch())
    expect(titles()).toEqual(['Milk', 'Bread'])
    expect(completed()).toBeNull()
    first.unmount()
    render(<Page from={start()} />)
    expect(hideSwitch()).toHaveProperty('checked', true)
    expect(titles()).toEqual(['Milk', 'Bread'])
  })
  it('hide-done: while hiding, Showing N of M and the filter choices count only the tasks still to do', async () => {
    localStorage.clear()
    render(<Page from={start()} />)
    expect(options('Filter: Due date')).toEqual(['All', 'No due date', 'Overdue', 'Today', 'Has a due date'])
    await userEvent.click(hideSwitch())
    expect(options('Filter: Due date')).toEqual(['All', 'No due date', 'Overdue', 'Has a due date'])
    await userEvent.click(hideSwitch())
    await userEvent.selectOptions(screen.getByLabelText('Filter: Due date'), 'Has a due date')
    expect(screen.getByText('Showing 2 of 3 tasks.')).toBeTruthy()
    await userEvent.click(hideSwitch())
    expect(screen.getByText('Showing 1 of 2 tasks.')).toBeTruthy()
    expect(titles()).toEqual(['Milk'])
  })
  it('hide-done: each list has its own choice, followed when the page moves to another list', async () => {
    localStorage.clear()
    const from = start()
    const { rerender } = render(<Page from={from} />)
    await userEvent.click(hideSwitch())
    rerender(<Page from={from} listId="tasks" />)
    expect(hideSwitch()).toHaveProperty('checked', false)
    expect(completed()).toBe('Completed (1)')
    rerender(<Page from={from} listId="shop" />)
    expect(hideSwitch()).toHaveProperty('checked', true)
    expect(completed()).toBeNull()
  })
  it('hide-done-switch: the switch sits in the filters row, and Clear filters leaves it on', async () => {
    localStorage.clear()
    render(<Page from={start()} />)
    expect(document.querySelector('.list-filters')?.contains(hideSwitch())).toBe(true)
    await userEvent.selectOptions(screen.getByLabelText('Filter: Due date'), 'Has a due date')
    await userEvent.click(hideSwitch())
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(hideSwitch()).toHaveProperty('checked', true)
    expect(titles()).toEqual(['Milk', 'Bread'])
    expect(screen.queryByText(/^Showing/)).toBeNull()
  })
  it('hide-done-switch: the page for ticking several tasks keeps its filters but has no switch', () => {
    localStorage.clear()
    render(<Page from={start()} selecting={true} />)
    expect(screen.getByLabelText('Filter: Due date')).toBeTruthy()
    expect(screen.queryByRole('switch', { name: 'Hide completed tasks' })).toBeNull()
  })
  it('hide-done-empty: a list with only done tasks says they are hidden; a filter that matches nothing says so first', async () => {
    localStorage.clear()
    render(<Page from={start()} listId="tasks" />)
    await userEvent.click(hideSwitch())
    expect(titles()).toEqual([])
    expect(screen.getByText('Nothing left to do. Completed tasks are hidden.')).toBeTruthy()
    await userEvent.click(hideSwitch())
    await userEvent.selectOptions(screen.getByLabelText('Filter: Due date'), 'No due date')
    await userEvent.click(hideSwitch())
    expect(screen.getByText('No tasks match these filters.')).toBeTruthy()
  })
})
