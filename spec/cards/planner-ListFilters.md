# planner ListFilters.tsx

**File:** `src/planner/ListFilters.tsx`
**Tests:** none
**Depends on:** `src/planner/types.ts`, `src/planner/listFilter.ts`

## Purpose
The quick filters above a list's tasks, kept in this browser for each list. Tested through `ListPage`.

## Rules
- **filters**: Focus plan and Priority only with the planning extras on; Due date always; "Showing N of M" and Clear filters while a filter is on.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'
import type { FocusPlan } from './types.ts'
import { NO_FILTER, isFiltered, readFilters, type ListFilter } from './listFilter.ts'

const ITEM = 'planner-list-filters'

/** A list's filter, kept in this browser for that list. */
export function useListFilter(listId: string): [ListFilter, (f: ListFilter) => void] {
  const [all, setAll] = useState(() => readFilters(localStorage.getItem(ITEM)))
  const choose = (f: ListFilter) => {
    const next = { ...readFilters(localStorage.getItem(ITEM)), [listId]: f }
    if (!isFiltered(f)) delete next[listId]
    localStorage.setItem(ITEM, JSON.stringify(next))
    setAll(next)
  }
  return [all[listId] ?? NO_FILTER, choose]
}

export interface ListFiltersProps {
  filter: ListFilter
  onFilter: (f: ListFilter) => void
  /** The open Focus plans, when the planning extras are on; otherwise only Due date can be filtered. */
  plans: FocusPlan[] | undefined
  shown: number
  total: number
}

/** The quick filters above a list's tasks. */
export function ListFilters({ filter, onFilter, plans, shown, total }: ListFiltersProps): JSX.Element {
  const set = (part: Partial<ListFilter>) => onFilter({ ...filter, ...part })
  return (
    <div className="planned-tools list-filters">
      {plans !== undefined && (
        <div className="field">
          <label htmlFor="filter-plan">Filter: Focus plan</label>
          <select id="filter-plan" value={filter.plan} onChange={(e) => set({ plan: e.target.value })}>
            <option value="all">All</option>
            <option value="none">No Focus plan</option>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      )}
      {plans !== undefined && (
        <div className="field">
          <label htmlFor="filter-priority">Filter: Priority</label>
          <select id="filter-priority" value={filter.priority} onChange={(e) => set({ priority: e.target.value as ListFilter['priority'] })}>
            <option value="all">All</option><option value="high">High</option><option value="medium">Medium</option>
            <option value="low">Low</option><option value="none">None</option>
          </select>
        </div>
      )}
      <div className="field">
        <label htmlFor="filter-due">Filter: Due date</label>
        <select id="filter-due" value={filter.due} onChange={(e) => set({ due: e.target.value as ListFilter['due'] })}>
          <option value="all">All</option><option value="none">No due date</option><option value="overdue">Overdue</option>
          <option value="today">Today</option><option value="set">Has a due date</option>
        </select>
      </div>
      {isFiltered(filter) && (
        <p>
          {'Showing ' + shown + ' of ' + total + (total === 1 ? ' task.' : ' tasks.')}{' '}
          <button type="button" className="secondary" onClick={() => onFilter(NO_FILTER)}>Clear filters</button>
        </p>
      )}
    </div>
  )
}
```
