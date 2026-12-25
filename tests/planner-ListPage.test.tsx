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
  it('filters: a filter narrows the list, follows changes to tasks, is kept for the list and can be cleared', async () => {
    localStorage.clear()
    const first = render(<Page from={start({ extras: true })} />)
    await userEvent.selectOptions(screen.getByLabelText('Filter: Focus plan'), 'No Focus plan')
    expect(titles()).toEqual(['Milk', 'Eggs'])
    expect(screen.getByText('Showing 2 of 3 tasks.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Milk' }))
    first.unmount()
    render(<Page from={start({ extras: true })} />)
    expect(screen.getByLabelText('Filter: Focus plan')).toHaveProperty('value', 'none')
    await userEvent.selectOptions(screen.getByLabelText('Filter: Due date'), 'Overdue')
    expect(titles()).toEqual([])
    expect(screen.getByText('No tasks match these filters.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(titles()).toEqual(['Milk', 'Bread', 'Eggs'])
    expect(screen.queryByText(/^Showing/)).toBeNull()
  })
  it('filters-from-list: the filters offer only the plans and priorities the list tasks use', () => {
    localStorage.clear()
    const d = start({ extras: true })
    d.plans = [...d.plans, { ...d.plans[0], id: 'other', name: 'Other plan' }]
    d.tasks = d.tasks.map((t) => (t.id === 'a' ? { ...t, priority: 'high' } : t))
    render(<Page from={d} />)
    const options = (label: string) => Array.from((screen.getByLabelText(label) as HTMLSelectElement).options).map((o) => o.textContent)
    expect(options('Filter: Focus plan')).toEqual(['All', 'No Focus plan', 'Pantry'])
    expect(options('Filter: Priority')).toEqual(['All', 'High', 'None'])
    expect(options('Filter: Due date')).toEqual(['All', 'No due date', 'Overdue', 'Has a due date'])
  })
  it('filters-gone-plan: a kept filter for a plan that is no longer open shows every task, and the select says All', () => {
    localStorage.setItem('planner-list-filters', JSON.stringify({ shop: { plan: 'finished-plan', priority: 'all', due: 'all' } }))
    render(<Page from={start({ extras: true })} />)
    expect(titles()).toEqual(['Milk', 'Bread', 'Eggs'])
    expect(screen.getByLabelText('Filter: Focus plan')).toHaveProperty('value', 'all')
    expect(screen.queryByText(/^Showing/)).toBeNull()
  })
  it('filters-extras: without the planning extras only Due date can be filtered', () => {
    localStorage.clear()
    render(<Page from={start({ extras: false })} />)
    expect(screen.queryByLabelText('Focus plan')).toBeNull()
    expect(screen.queryByLabelText('Priority')).toBeNull()
    expect(screen.getByLabelText('Filter: Due date')).toBeTruthy()
  })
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
  it('sort-more: sorting by Focus plan puts tasks with none last, Reverse order flips the rest, and the choice needs the planning extras', async () => {
    const { unmount } = render(<Page from={start({ extras: true })} />)
    await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'Focus plan')
    expect(titles()).toEqual(['Bread', 'Milk', 'Eggs'])
    await userEvent.click(screen.getByLabelText('Reverse order'))
    expect(titles()).toEqual(['Bread', 'Milk', 'Eggs'])
    await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'Due date')
    expect(titles()).toEqual(['Milk', 'Bread', 'Eggs'])
    unmount()
    const off = start({ extras: false })
    off.lists = off.lists.map((l) => (l.id === 'shop' ? { ...l, sort: 'focus' } : l))
    render(<Page from={off} />)
    expect(screen.getByLabelText('Sort by')).toHaveProperty('value', '')
    expect(titles()).toEqual(['Milk', 'Bread', 'Eggs'])
  })
  it('select-filtered: select mode keeps the list filters, so Select all selects only the tasks they show, and Set field changes those', async () => {
    localStorage.setItem('planner-list-filters', JSON.stringify({ shop: { plan: 'none', priority: 'all', due: 'all' } }))
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page from={start({ extras: true })} selecting onData={onData} />)
    expect(screen.getByLabelText('Filter: Focus plan')).toHaveProperty('value', 'none')
    await userEvent.click(screen.getByRole('button', { name: 'Select all' }))
    expect(screen.getByRole('status').textContent).toBe('1 task selected')
    await userEvent.selectOptions(screen.getByLabelText('Field'), 'Priority')
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'Low')
    await userEvent.click(screen.getByRole('button', { name: 'Set field' }))
    expect(onData.mock.lastCall?.[0].tasks.map((t) => [t.title, t.priority])).toEqual([['Milk', 'low'], ['Bread', ''], ['Eggs', ''], ['Call Ann', '']])
    localStorage.clear()
  })
  it('selecting-fields: the Set field box on the list offers its custom fields, and sets one on the selected tasks', async () => {
    localStorage.clear()
    const d = start()
    d.fields = [{ id: 'sup', name: 'Supplier', type: 'choice', options: ['Acme', 'Bunnings'], updatedAt: '2020-01-01T00:00:00.000Z' }]
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page from={d} selecting onData={onData} />)
    await userEvent.click(screen.getByRole('button', { name: 'Select: Bread' }))
    await userEvent.selectOptions(screen.getByLabelText('Field'), 'Supplier')
    await userEvent.selectOptions(screen.getByLabelText('Supplier'), 'Acme')
    await userEvent.click(screen.getByRole('button', { name: 'Set field' }))
    expect(onData.mock.lastCall?.[0].tasks.find((t) => t.id === 'b')?.custom).toEqual({ sup: 'Acme' })
  })
  it('duplicate: Duplicate list makes the copy and opens it', async () => {
    const go = vi.fn()
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page from={start()} go={go} onData={onData} />)
    await userEvent.click(screen.getByRole('button', { name: 'Duplicate list' }))
    const copy = onData.mock.lastCall?.[0].lists.find((l) => l.name === 'Shopping copy')
    expect(copy).toBeTruthy()
    expect(go).toHaveBeenLastCalledWith('#/planner/list/' + copy?.id)
  })
  it('print: Print list opens the browser print', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
    render(<Page from={start()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Print list' }))
    expect(print).toHaveBeenCalledTimes(1)
    print.mockRestore()
  })
  it('colour: choosing a colour marks the page with it', async () => {
    const { container } = render(<Page from={start()} />)
    expect(container.querySelector('section.task-view')?.hasAttribute('data-colour')).toBe(false)
    await userEvent.selectOptions(screen.getByLabelText('Colour'), 'Purple')
    expect(container.querySelector('section.task-view')?.getAttribute('data-colour')).toBe('purple')
  })
  it('grid: choosing Grid shows the open tasks as a table, is saved on the list, and List brings the rows back', async () => {
    let saved: PlannerData | null = null
    const { container } = render(<Page from={start()} onData={(d) => { saved = d }} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Grid' }))
    const rows = Array.from(container.querySelectorAll('.search-grid tbody tr')).map((r) => r.querySelector('td input')?.getAttribute('value'))
    expect(rows).toEqual(['Milk', 'Bread'])
    expect(titles()).toEqual(['Eggs'])
    expect((saved as PlannerData | null)?.lists.find((l) => l.id === 'shop')?.show).toBe('grid')
    await userEvent.click(screen.getByRole('radio', { name: 'List' }))
    expect(container.querySelector('.search-grid')).toBeNull()
    expect(titles()).toEqual(['Milk', 'Bread', 'Eggs'])
  })
  it('grid-layout: the grid has one column for each field of the list layout, in its order', () => {
    const d = start()
    d.settings = { ...d.settings, layouts: [{ id: 'l', name: 'Shop', fields: ['notes', 'due'] }] }
    d.lists = d.lists.map((l) => (l.id === 'shop' ? { ...l, show: 'grid', layoutId: 'l' } : l))
    const { container } = render(<Page from={d} />)
    expect(Array.from(container.querySelectorAll('.search-grid th')).map((h) => h.textContent)).toEqual(['Title', 'Notes', 'Due date'])
    expect(Array.from(container.querySelectorAll('.search-grid tbody tr:first-child td input')).map((c) => (c as HTMLInputElement).value)).toEqual(['Milk', '', '2027-03-09'])
  })
  it('grid-edit: a cell changed in the list grid is saved on the task', async () => {
    let saved: PlannerData | null = null
    const d = start()
    d.settings = { ...d.settings, layouts: [{ id: 'l', name: 'Shop', fields: ['notes', 'due'] }] }
    d.lists = d.lists.map((l) => (l.id === 'shop' ? { ...l, show: 'grid', layoutId: 'l' } : l))
    render(<Page from={d} onData={(x) => { saved = x }} />)
    await userEvent.type(screen.getByLabelText('Notes: Milk'), 'Oat milk{Enter}')
    expect((saved as PlannerData | null)?.tasks.find((t) => t.id === 'a')?.notes).toBe('Oat milk')
  })
  it('row-layout: with a task layout each row shows its fields in order; with none the rows look as before', () => {
    const d = start()
    d.tasks = d.tasks.map((t) => (t.id === 'a' ? { ...t, notes: 'Semi-skimmed' } : t))
    const plain = render(<Page from={d} />)
    expect(plain.container.querySelector('.task .meta')?.textContent).toBe('9 Mar 2027')
    plain.unmount()
    d.settings = { ...d.settings, layouts: [{ id: 'l', name: 'Shop', fields: ['notes', 'due'] }] }
    d.lists = d.lists.map((l) => (l.id === 'shop' ? { ...l, layoutId: 'l' } : l))
    const { container } = render(<Page from={d} />)
    expect(container.querySelector('.task .meta')?.textContent).toBe('Notes: Semi-skimmed · Due date: 9 Mar 2027')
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
  it('row-priority: with the planning extras each row sets its task priority; without them there is no row control', async () => {
    const onData = vi.fn<(d: PlannerData) => void>()
    const { unmount } = render(<Page from={start({ extras: true })} onData={onData} />)
    await userEvent.selectOptions(screen.getByLabelText('Priority: Bread'), 'Low')
    expect(onData.mock.lastCall?.[0].tasks.find((t) => t.id === 'b')?.priority).toBe('low')
    expect(screen.getByLabelText('Priority: Bread')).toHaveProperty('value', 'low')
    unmount()
    render(<Page from={start({ extras: false })} />)
    expect(screen.queryByLabelText('Priority: Bread')).toBeNull()
  })
  it('selecting', async () => {
    const go = vi.fn()
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page from={start()} selecting={true} go={go} onData={onData} />)
    expect(screen.queryByText('Eggs')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Select: Milk' }))
    await userEvent.click(screen.getByRole('button', { name: 'Complete' }))
    expect(onData.mock.lastCall?.[0].tasks.filter((t) => t.done).map((t) => t.title)).toEqual(['Milk', 'Eggs'])
    await waitFor(() => expect(go).toHaveBeenCalledWith('#/planner/list/shop'))
  })
  it("task-layout: a task with a layout of its own shows that layout's fields on its row, and in the grid leaves the others empty", () => {
    // "Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."
    const d = start()
    d.tasks = d.tasks.map((t) => (t.id === 'a' ? { ...t, notes: 'Semi-skimmed', layoutId: 'n' } : t))
    d.settings = { ...d.settings, layouts: [{ id: 'l', name: 'Shop', fields: ['notes', 'due'] }, { id: 'n', name: 'Notes only', fields: ['notes'] }] }
    d.lists = d.lists.map((l) => (l.id === 'shop' ? { ...l, layoutId: 'l' } : l))
    const rows = render(<Page from={d} />)
    expect(rows.container.querySelector('.task .meta')?.textContent).toBe('Notes: Semi-skimmed')
    rows.unmount()
    d.lists = d.lists.map((l) => (l.id === 'shop' ? { ...l, show: 'grid' } : l))
    const { container } = render(<Page from={d} />)
    const cells = Array.from(container.querySelectorAll('.search-grid tbody tr:first-child td'))
    expect(cells.map((c) => c.className)).toEqual(['', '', 'grid-off'])
    expect(cells[2].textContent).toBe('')
  })
})
