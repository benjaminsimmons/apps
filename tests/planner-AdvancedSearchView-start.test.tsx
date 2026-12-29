// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { JSX } from 'react'
import { AdvancedSearchView, type AdvancedSearchViewProps } from '../src/planner/AdvancedSearchView.tsx'
import type { Condition, PlannerData, Task } from '../src/planner/types.ts'
import { sampleData, sampleTask, T0 } from './planner-fixtures.ts'

function data(): PlannerData {
  return {
    ...sampleData([
      sampleTask('a', 'shop', { title: 'Buy milk' }),
      sampleTask('b', 'tasks', { title: 'Pay bill', notes: 'Milk money' }),
      sampleTask('c', 'shop', { title: 'Bread' }),
    ]),
    searches: [{ id: 's1', name: 'Bills', done: 'open', groups: [[{ id: 'k', field: 'title', text: 'bill' }]], updatedAt: T0.toISOString() }],
  }
}
let n = 0
const props = (extra: Partial<AdvancedSearchViewProps> = {}): AdvancedSearchViewProps => ({
  data: data(), newId: () => { n += 1; return 'id' + String(n) }, onOpen: vi.fn(),
  actions: { addSearch: vi.fn(() => true), editSearch: vi.fn(() => true), deleteSearch: vi.fn(() => true) },
  renderList: (tasks: Task[]): JSX.Element => <ul aria-label="Results">{tasks.map((t) => <li key={t.id}>{t.title}</li>)}</ul>, ...extra,
})
const results = () => within(screen.getByRole('list', { name: 'Results' })).queryAllByRole('listitem').map((li) => li.textContent)
const start: Condition[][] = [[{ id: 'w', field: 'words', text: 'milk' }, { id: 'l', field: 'list', values: ['shop'] }]]
const checkbox = (name: string) => screen.getByRole('checkbox', { name }) as HTMLInputElement

// "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"
describe('AdvancedSearchView: a search that starts with conditions', () => {
  it('start: the page opens with the words as Title or notes and the list ticked, and its results', () => {
    render(<AdvancedSearchView {...props({ start })} />)
    expect(screen.getByLabelText('Title or notes contains')).toHaveProperty('value', 'milk')
    expect(checkbox('Shopping').checked).toBe(true)
    expect(checkbox('Tasks').checked).toBe(false)
    expect((screen.getByLabelText('Saved') as HTMLSelectElement).value).toBe('')
    expect((screen.getByLabelText('Done') as HTMLSelectElement).value).toBe('open')
    expect(results()).toEqual(['Buy milk'])
  })
  it('start: more lists can be ticked, one unticked, and the List condition removed to search every list', async () => {
    render(<AdvancedSearchView {...props({ start })} />)
    await userEvent.click(checkbox('Tasks'))
    expect(results()).toEqual(['Buy milk', 'Pay bill'])
    await userEvent.click(checkbox('Shopping'))
    expect(results()).toEqual(['Pay bill'])
    await userEvent.click(screen.getByRole('button', { name: 'Remove: List' }))
    expect(screen.queryByRole('checkbox', { name: 'Shopping' })).toBeNull()
    expect(screen.getByLabelText('Title or notes contains')).toHaveProperty('value', 'milk')
    expect(results()).toEqual(['Buy milk', 'Pay bill'])
  })
  it('start: the started search counts as not saved, so choosing a saved search asks first', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<AdvancedSearchView {...props({ start })} />)
    await userEvent.selectOptions(screen.getByLabelText('Saved'), 'Bills')
    expect(confirm).toHaveBeenCalledWith('Your changes to this search are not saved. Leave them?')
    expect(screen.getByLabelText('Title or notes contains')).toHaveProperty('value', 'milk')
    confirm.mockRestore()
  })
  it('start: without start the page opens with no conditions and every open task', () => {
    render(<AdvancedSearchView {...props()} />)
    expect(screen.queryByLabelText('Field')).toBeNull()
    expect(results()).toEqual(['Buy milk', 'Pay bill', 'Bread'])
  })
})
