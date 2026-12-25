// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ListFilters, type ListFiltersProps } from '../src/planner/ListFilters.tsx'
import { NO_FILTER, type ListFilter } from '../src/planner/listFilter.ts'

const overdue: ListFilter = { ...NO_FILTER, due: 'overdue' }
const props = (extra: Partial<ListFiltersProps> = {}): ListFiltersProps => ({ filter: overdue, onFilter: vi.fn(), plans: undefined, shown: 1, total: 3, ...extra })
const row = (container: HTMLElement) => Array.from(container.querySelector('.list-filters')?.children ?? []).map((e) => e.tagName + (e.className ? '.' + e.className : ''))

// "Filters should be included in the expandable and collapsible list option to save space on screen"
describe('ListFilters: the Showing line', () => {
  it('note: while a filter is on, the row ends with the Showing line after the extra controls, and Clear filters calls onFilter(NO_FILTER)', async () => {
    const onFilter = vi.fn()
    const { container } = render(<ListFilters {...props({ onFilter })}><span>Extra</span></ListFilters>)
    expect(row(container)).toEqual(['DIV.field', 'SPAN', 'P.filter-note'])
    expect(container.querySelector('.list-filters > p.filter-note')?.textContent).toBe('Showing 1 of 3 tasks. Clear filters')
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(onFilter).toHaveBeenCalledTimes(1)
    expect(onFilter).toHaveBeenCalledWith(NO_FILTER)
  })
  it('note: with no filter on there is no Showing line', () => {
    const { container } = render(<ListFilters {...props({ filter: NO_FILTER })} />)
    expect(row(container)).toEqual(['DIV.field'])
    expect(screen.queryByText(/^Showing/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull()
  })
  it('note-outside: with noteOutside the row leaves the Showing line out, even with a filter on, and keeps its fields and extra controls', () => {
    const { container } = render(<ListFilters {...props({ noteOutside: true })}><span>Extra</span></ListFilters>)
    expect(row(container)).toEqual(['DIV.field', 'SPAN'])
    expect(screen.queryByText(/^Showing/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull()
    expect(screen.getByLabelText('Filter: Due date')).toHaveProperty('value', 'overdue')
  })
})
