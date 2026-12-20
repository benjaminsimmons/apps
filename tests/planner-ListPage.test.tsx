// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ListPage, type ListPageProps } from '../src/planner/ListPage.tsx'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

const start = (settings: Partial<PlannerData['settings']> = {}): PlannerData => {
  const d = sampleData([
    sampleTask('a', 'shop', { title: 'Milk', rank: 1, due: '2027-03-09' }), sampleTask('b', 'shop', { title: 'Bread', rank: 2, due: '2027-03-02', focusId: 'p' }),
    sampleTask('c', 'shop', { title: 'Eggs', done: true }), sampleTask('d', 'tasks', { title: 'Call Ann' }),
  ])
  d.settings = { ...d.settings, ...settings }
  d.areas = [{ id: 'h', name: 'Home', updatedAt: '2020-01-01T00:00:00.000Z' }]
  d.plans = [{ id: 'p', name: 'Pantry', goal: '', start: '2027-01-01', end: '2027-04-01', finished: false, updatedAt: '2020-01-01T00:00:00.000Z' }]
  return d
}
function Page({ from, onData, ...rest }: { from: PlannerData; onData?: (d: PlannerData) => void } & Partial<ListPageProps>) {
  const { data, actions } = usePageData(from, onData)
  return <ListPage data={data} today="2027-03-05" listId="shop" selecting={false} selectedId={null} actions={actions} go={() => undefined} onOpen={() => undefined} {...rest} />
}
const titles = () => Array.from(document.querySelectorAll('ul.tasks .title')).map((e) => e.textContent)

describe('ListPage', () => {
  it('missing-list', () => {
    render(<Page from={start()} listId="gone" />)
    expect(screen.getByRole('heading', { level: 1, name: 'List not found' })).toBeTruthy()
    expect(screen.getByText('This list no longer exists.')).toBeTruthy()
  })
  it('tasks', async () => {
    const onOpen = vi.fn()
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page from={start()} onOpen={onOpen} onData={onData} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Shopping' })).toBeTruthy()
    expect(screen.queryByText('Call Ann')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Milk' }))
    expect(onOpen).toHaveBeenCalledWith('a')
    await userEvent.type(screen.getByLabelText('Add a task'), 'Jam{Enter}')
    expect(onData.mock.lastCall?.[0].tasks.at(-1)).toMatchObject({ title: 'Jam', listId: 'shop' })
  })
  it('sorted', async () => {
    render(<Page from={start({ moveButtons: true })} />)
    expect(titles().slice(0, 2)).toEqual(['Milk', 'Bread'])
    expect(document.querySelector('li.task')?.getAttribute('draggable')).toBe('true')
    await userEvent.click(screen.getByRole('button', { name: 'Move up: Bread' }))
    expect(titles().slice(0, 2)).toEqual(['Bread', 'Milk'])
    await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'title')
    expect(screen.queryByRole('button', { name: /^Move up/ })).toBeNull()
    expect(document.querySelector('li.task')?.getAttribute('draggable')).toBeNull()
  })
  it('options', async () => {
    const go = vi.fn()
    render(<Page from={start()} go={go} />)
    expect(screen.queryByLabelText('Move to area')).toBeNull()
    expect(document.querySelector('.plan-name')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Select tasks' }))
    expect(go).toHaveBeenCalledWith('#/planner/list/shop?select=1')
    await userEvent.click(screen.getByRole('button', { name: 'Delete list' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this list' }))
    expect(go).toHaveBeenLastCalledWith('#/planner/my-day')
  })
  it('extras', () => {
    render(<Page from={start({ extras: true })} />)
    expect(screen.getByLabelText('Move to area')).toBeTruthy()
    expect(document.querySelector('.plan-name')?.textContent).toBe('Pantry')
  })
  it('selecting', async () => {
    const go = vi.fn()
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page from={start()} selecting={true} go={go} onData={onData} />)
    expect(screen.queryByLabelText('Eggs')).toBeNull()
    await userEvent.click(screen.getByLabelText('Milk'))
    await userEvent.click(screen.getByRole('button', { name: 'Complete' }))
    expect(onData.mock.lastCall?.[0].tasks.filter((t) => t.done).map((t) => t.title)).toEqual(['Milk', 'Eggs'])
    await waitFor(() => expect(go).toHaveBeenCalledWith('#/planner/list/shop'))
  })
})
