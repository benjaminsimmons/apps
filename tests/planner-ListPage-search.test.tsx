// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ListPage, type ListPageProps } from '../src/planner/ListPage.tsx'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

const start = (settings: Partial<PlannerData['settings']> = {}): PlannerData => {
  const d = sampleData([
    sampleTask('a', 'shop', { title: 'Milk', rank: 1, due: '2027-03-01' }),
    sampleTask('b', 'shop', { title: 'Bread', rank: 2, notes: 'Get oat milk too' }),
    sampleTask('c', 'shop', { title: 'Eggs', rank: 3, due: '2027-03-05' }),
    sampleTask('d', 'tasks', { title: 'Call Ann' }),
  ])
  d.settings = { ...d.settings, ...settings }
  return d
}
function Page({ from, ...rest }: { from: PlannerData } & Partial<ListPageProps>) {
  const { data, actions } = usePageData(from)
  return <ListPage data={data} today="2027-03-05" listId="shop" selecting={false} selectedId={null} actions={actions} go={() => undefined} onOpen={() => undefined} {...rest} />
}
const titles = () => Array.from(document.querySelectorAll('ul.tasks .title')).map((e) => e.textContent)
const box = () => screen.getByLabelText('Search this list') as HTMLInputElement

// "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"
describe('ListPage: search this list', () => {
  it('search-words: the words narrow the list by title or notes together with the filters, Showing counts them, and Clear filters empties the box', async () => {
    localStorage.clear()
    render(<Page from={start()} />)
    await userEvent.type(box(), 'MILK')
    expect(titles()).toEqual(['Milk', 'Bread'])
    expect(screen.getByText('Showing 2 of 3 tasks.')).toBeTruthy()
    await userEvent.selectOptions(screen.getByLabelText('Filter: Due date'), 'Has a due date')
    expect(titles()).toEqual(['Milk'])
    expect(screen.getByText('Showing 1 of 3 tasks.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(box().value).toBe('')
    expect(titles()).toEqual(['Milk', 'Bread', 'Eggs'])
    expect(screen.queryByText(/^Showing/)).toBeNull()
  })
  it('search-empty: words no task holds say so, with the words', async () => {
    localStorage.clear()
    render(<Page from={start()} />)
    await userEvent.type(box(), ' paint ')
    expect(titles()).toEqual([])
    expect(screen.getByText('No tasks in this list match "paint".')).toBeTruthy()
  })
  it('search-filtered: while searching, the tasks cannot be dragged or moved', async () => {
    localStorage.clear()
    render(<Page from={start({ moveButtons: true })} />)
    expect(screen.getByRole('button', { name: 'Move up: Bread' })).toBeTruthy()
    expect(document.querySelector('li.task')?.getAttribute('draggable')).toBe('true')
    await userEvent.type(box(), 'milk')
    expect(screen.queryByRole('button', { name: /^Move up/ })).toBeNull()
    expect(document.querySelector('li.task')?.getAttribute('draggable')).toBeNull()
  })
  it('search-advanced: Advanced search on this list opens Advanced search with the list and the words', async () => {
    localStorage.clear()
    const go = vi.fn()
    render(<Page from={start()} go={go} />)
    await userEvent.click(screen.getByRole('button', { name: 'Advanced search on this list' }))
    expect(go).toHaveBeenLastCalledWith('#/planner/advanced-search?lists=shop')
    await userEvent.type(box(), ' milk ')
    await userEvent.click(screen.getByRole('button', { name: 'Advanced search on this list' }))
    expect(go).toHaveBeenLastCalledWith('#/planner/advanced-search?q=milk&lists=shop')
  })
  it('search-fresh: the box starts empty on every list, even one visited before', async () => {
    localStorage.clear()
    const from = start()
    const { rerender } = render(<Page from={from} />)
    await userEvent.type(box(), 'milk')
    expect(titles()).toEqual(['Milk', 'Bread'])
    rerender(<Page from={from} listId="tasks" />)
    expect(box().value).toBe('')
    expect(titles()).toEqual(['Call Ann'])
    rerender(<Page from={from} listId="shop" />)
    expect(box().value).toBe('')
    expect(titles()).toEqual(['Milk', 'Bread', 'Eggs'])
  })
  it('search-words: the words stay on the Select tasks page, which offers only the tasks they find and no Advanced search button', async () => {
    localStorage.clear()
    const from = start()
    const { rerender } = render(<Page from={from} />)
    await userEvent.type(box(), 'milk')
    rerender(<Page from={from} selecting={true} />)
    expect(box().value).toBe('milk')
    expect(screen.getByRole('button', { name: 'Select: Milk' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Select: Bread' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Select: Eggs' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Advanced search on this list' })).toBeNull()
  })
})
