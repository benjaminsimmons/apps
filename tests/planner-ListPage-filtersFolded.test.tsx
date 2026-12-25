// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ListPage, type ListPageProps } from '../src/planner/ListPage.tsx'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

const start = (): PlannerData => sampleData([
  sampleTask('a', 'shop', { title: 'Milk', rank: 1, due: '2027-03-01' }),
  sampleTask('b', 'shop', { title: 'Bread', rank: 2 }),
  sampleTask('c', 'shop', { title: 'Eggs', rank: 3, due: '2027-03-09' }),
])
function Page({ from, ...rest }: { from: PlannerData } & Partial<ListPageProps>) {
  const { data, actions } = usePageData(from)
  return <ListPage data={data} today="2027-03-05" listId="shop" selecting={false} selectedId={null} actions={actions} go={() => undefined} onOpen={() => undefined} {...rest} />
}
const titles = () => Array.from(document.querySelectorAll('ul.tasks .title')).map((e) => e.textContent)
const options = () => document.querySelector('details.list-tools')
const keepDated = () => localStorage.setItem('planner-list-filters', JSON.stringify({ shop: { plan: 'all', priority: 'all', due: 'set' } }))

// "Filters should be included in the expandable and collapsible list option to save space on screen"
describe('ListPage: the filters folded inside List options', () => {
  it('filters-folded: the filters row and its Hide completed tasks switch are first inside the closed List options', () => {
    localStorage.clear()
    render(<Page from={start()} />)
    expect(options()?.hasAttribute('open')).toBe(false)
    expect(options()?.querySelector(':scope > summary + .list-filters')).not.toBeNull()
    expect(options()?.contains(screen.getByLabelText('Filter: Due date'))).toBe(true)
    expect(options()?.contains(screen.getByRole('switch', { name: 'Hide completed tasks' }))).toBe(true)
    expect(screen.queryByText(/^Showing/)).toBeNull()
  })
  it('filter-note: a filter on shows the Showing line straight after List options, outside it, with the only Clear filters button', async () => {
    localStorage.clear()
    render(<Page from={start()} />)
    await userEvent.selectOptions(screen.getByLabelText('Filter: Due date'), 'Has a due date')
    expect(titles()).toEqual(['Milk', 'Eggs'])
    const note = screen.getByText('Showing 2 of 3 tasks.')
    expect(note.className).toBe('filter-note')
    expect(options()?.contains(note)).toBe(false)
    expect(document.querySelector('details.list-tools + p.filter-note')).toBe(note)
    expect(screen.getAllByRole('button', { name: 'Clear filters' })).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(titles()).toEqual(['Milk', 'Bread', 'Eggs'])
    expect(screen.queryByText(/^Showing/)).toBeNull()
    expect(screen.getByLabelText('Filter: Due date')).toHaveProperty('value', 'all')
  })
  it('filter-note: a kept filter shows its line as the page opens, with List options still closed, and clearing leaves Hide completed tasks on', async () => {
    localStorage.clear()
    keepDated()
    render(<Page from={start()} />)
    expect(options()?.hasAttribute('open')).toBe(false)
    expect(screen.getByText('Showing 2 of 3 tasks.')).toBeTruthy()
    await userEvent.click(screen.getByRole('switch', { name: 'Hide completed tasks' }))
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.getByRole('switch', { name: 'Hide completed tasks' })).toHaveProperty('checked', true)
    expect(screen.queryByText(/^Showing/)).toBeNull()
  })
  it('select-note: the page for ticking several tasks keeps the filters above the tasks, with the Showing line at the end of their row', () => {
    localStorage.clear()
    keepDated()
    render(<Page from={start()} selecting={true} />)
    const row = document.querySelector('.list-filters')
    expect(row?.contains(screen.getByLabelText('Filter: Due date'))).toBe(true)
    expect(row?.lastElementChild?.matches('p.filter-note')).toBe(true)
    expect(row?.lastElementChild?.textContent).toBe('Showing 2 of 3 tasks. Clear filters')
    expect(document.querySelectorAll('p.filter-note')).toHaveLength(1)
  })
})
