// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { JSX } from 'react'
import { AdvancedSearchView, type AdvancedSearchViewProps } from '../src/planner/AdvancedSearchView.tsx'
import type { PlannerData, Task } from '../src/planner/types.ts'
import { sampleData, sampleTask, T0 } from './planner-fixtures.ts'

function data(): PlannerData {
  return {
    ...sampleData([sampleTask('a', 'tasks', { title: 'Pay the invoice', custom: { sup: 'Acme' } }), sampleTask('b', 'shop', { title: 'Buy paint' })]),
    fields: [{ id: 'sup', name: 'Supplier', type: 'choice', options: ['Acme', 'Bunnings'], updatedAt: T0.toISOString() }],
    searches: [{ id: 's1', name: 'Bills', done: 'all', groups: [[{ id: 'k', field: 'title', text: 'invoice' }]], show: 'grid', layoutId: null, updatedAt: T0.toISOString() }],
  }
}
let n = 0
const props = (extra: Partial<AdvancedSearchViewProps> = {}): AdvancedSearchViewProps => ({
  data: data(), newId: () => 'id' + (n += 1), onOpen: vi.fn(),
  actions: { addSearch: vi.fn(() => true), editSearch: vi.fn(() => true), deleteSearch: vi.fn(() => true) },
  renderList: (tasks: Task[]): JSX.Element => <ul aria-label="Results">{tasks.map((t) => <li key={t.id}>{t.title}</li>)}</ul>, ...extra,
})
const results = () => within(screen.getByRole('list', { name: 'Results' })).queryAllByRole('listitem').map((li) => li.textContent)

describe('AdvancedSearchView', () => {
  it('select: the results can be selected, and the chosen action runs on the selected ones before the search comes back', async () => {
    const select = {
      lists: sampleData().lists, today: '2027-03-05', plans: undefined,
      onComplete: vi.fn(() => true), onMove: vi.fn(() => true), onDelete: vi.fn(() => true), onChange: vi.fn(() => true),
    }
    const { unmount } = render(<AdvancedSearchView {...props()} />)
    expect(screen.queryByRole('button', { name: 'Select' })).toBeNull()
    unmount()
    render(<AdvancedSearchView {...props({ select })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add condition' }))
    await userEvent.type(screen.getByLabelText('Title contains'), 'invoice')
    await userEvent.click(screen.getByRole('button', { name: 'Select' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Select search results')
    expect(Array.from(document.querySelectorAll('.sprint-pick-list .sprint-pick-title')).map((e) => e.textContent)).toEqual(['Pay the invoice'])
    await userEvent.click(screen.getByRole('button', { name: 'Select all' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete 1 task' }))
    expect(select.onDelete).toHaveBeenCalledWith(['a'])
    expect(screen.getByLabelText('Title contains')).toHaveProperty('value', 'invoice')
    await userEvent.click(screen.getByRole('button', { name: 'Select' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Advanced search')
  })
  it('select-fields: the Set field box on the selected results offers the custom fields', async () => {
    const select = {
      lists: sampleData().lists, today: '2027-03-05', plans: undefined,
      onComplete: vi.fn(() => true), onMove: vi.fn(() => true), onDelete: vi.fn(() => true), onChange: vi.fn(() => true),
    }
    render(<AdvancedSearchView {...props({ select })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Select' }))
    const field = screen.getByLabelText('Field') as HTMLSelectElement
    expect(Array.from(field.options).map((o) => o.textContent)).toEqual(['Choose a field', 'Due date', 'Starred', 'Waiting for you', 'Supplier'])
    await userEvent.click(screen.getByRole('button', { name: 'Select: Buy paint' }))
    await userEvent.selectOptions(field, 'Supplier')
    await userEvent.selectOptions(screen.getByLabelText('Supplier'), 'Bunnings')
    await userEvent.click(screen.getByRole('button', { name: 'Set field' }))
    expect(select.onChange).toHaveBeenCalledWith(['b'], { custom: { sup: 'Bunnings' } })
  })
  it('conditions: add, fill in, change the field, and OR another group; the results follow', async () => {
    render(<AdvancedSearchView {...props()} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Advanced search')
    expect(results()).toEqual(['Pay the invoice', 'Buy paint'])
    await userEvent.click(screen.getByRole('button', { name: 'Add condition' }))
    await userEvent.type(screen.getByLabelText('Title contains'), 'invoice')
    expect(results()).toEqual(['Pay the invoice'])
    await userEvent.click(screen.getByRole('button', { name: 'Add OR group' }))
    const second = screen.getAllByRole('group', { name: /match all of these/i })[1]
    await userEvent.selectOptions(within(second).getByLabelText('Field'), 'List')
    await userEvent.click(within(second).getByLabelText('Shopping'))
    expect(results()).toEqual(['Pay the invoice', 'Buy paint'])
    await userEvent.selectOptions(screen.getByLabelText('Done'), 'Done')
    expect(results()).toEqual([])
  })
  it('unsaved: choosing another search asks before unsaved changes are lost', async () => {
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<AdvancedSearchView {...props()} />)
    await userEvent.selectOptions(screen.getByLabelText('Saved'), 'Bills')
    expect(ask).not.toHaveBeenCalled()
    await userEvent.type(screen.getByLabelText('Title contains'), ' paid')
    await userEvent.selectOptions(screen.getByLabelText('Saved'), 'New search')
    expect(ask).toHaveBeenCalledWith('Your changes to this search are not saved. Leave them?')
    expect(screen.getByLabelText('Title contains')).toHaveProperty('value', 'invoice paid')
    ask.mockReturnValue(true)
    await userEvent.selectOptions(screen.getByLabelText('Saved'), 'New search')
    expect(screen.queryByLabelText('Title contains')).toBeNull()
    ask.mockRestore()
  })
  it('problem: a condition that cannot be used says why beside it', async () => {
    render(<AdvancedSearchView {...props()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add condition' }))
    await userEvent.selectOptions(screen.getByLabelText('Field'), 'Due date')
    fireEvent.change(screen.getByLabelText('Due date from'), { target: { value: '2027-02-01' } })
    fireEvent.change(screen.getByLabelText('Due date to'), { target: { value: '2027-01-01' } })
    expect(screen.getByText('The end date is before the start.')).toBeTruthy()
  })
  it('saved: save a new search, apply one, save its changes, rename and delete it', async () => {
    const p = props()
    render(<AdvancedSearchView {...p} />)
    await userEvent.type(screen.getByLabelText('Name'), 'Mine')
    await userEvent.click(screen.getByRole('button', { name: 'Save search' }))
    expect(p.actions.addSearch).toHaveBeenCalledWith({ name: 'Mine', done: 'open', groups: [], show: 'list', layoutId: null }, expect.any(String))
    expect(screen.getByRole('status').textContent).toBe('Search saved.')
    await userEvent.selectOptions(screen.getByLabelText('Saved'), 'Bills')
    expect(screen.getByLabelText('Title contains')).toHaveProperty('value', 'invoice')
    expect(screen.getByRole('table')).toBeTruthy()
    await userEvent.click(screen.getByLabelText('List'))
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(p.actions.editSearch).toHaveBeenLastCalledWith('s1', { done: 'all', groups: [[{ id: 'k', field: 'title', text: 'invoice' }]], show: 'list', layoutId: null })
    await userEvent.clear(screen.getByLabelText('Name'))
    await userEvent.type(screen.getByLabelText('Name'), 'Invoices{Enter}')
    expect(p.actions.editSearch).toHaveBeenLastCalledWith('s1', { name: 'Invoices' })
    await userEvent.click(screen.getByRole('button', { name: 'Delete search' }))
    expect(p.actions.deleteSearch).toHaveBeenCalledWith('s1')
  })
  it('grid: Title, then the fields of the chosen layout; a title opens its task', async () => {
    const d = data()
    d.settings.layouts = [{ id: 'l', name: 'Buying', fields: ['custom:sup', 'steps', 'list'] }]
    const p = props({ data: d })
    render(<AdvancedSearchView {...p} />)
    await userEvent.click(screen.getByLabelText('Grid'))
    await userEvent.selectOptions(screen.getByLabelText('Grid fields from layout'), 'Buying')
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Title', 'Supplier', 'Steps', 'List'])
    expect(within(table).getAllByRole('row')[1].textContent).toBe('Pay the invoiceAcmeTasks')
    await userEvent.click(within(table).getByRole('button', { name: 'Buy paint' }))
    expect(p.onOpen).toHaveBeenCalledWith('b')
  })
  it('grid-edit: with onSave the results grid is edited in place, and the change is passed on', async () => {
    const onSave = vi.fn(() => true)
    render(<AdvancedSearchView {...props({ onSave })} />)
    await userEvent.click(screen.getByLabelText('Grid'))
    await userEvent.type(screen.getByLabelText('Title: Buy paint'), ' and brushes{Enter}')
    expect(onSave).toHaveBeenCalledWith('b', { title: 'Buy paint and brushes' })
  })
})
