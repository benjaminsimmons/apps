import { useState, type JSX, type ReactNode } from 'react'
import type { FocusPlan } from './types.ts'
import { NO_FILTER, isFiltered, readFilters, type FilterChoices, type ListFilter } from './listFilter.ts'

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
  /** Only these choices are offered, besides All; every choice is offered when left out. */
  choices?: FilterChoices
  /** More controls for the same row, such as the Hide completed tasks switch; shown after Due date. */
  children?: ReactNode
  /** The words in the Search this list box; '' when left out. */
  words?: string
  /** Called with the box's new text; the box shows only when this is given. */
  onWords?: (words: string) => void
  /** Opens Advanced search from this list; its button shows only when this is given. */
  onAdvanced?: () => void
}

const PRIORITY_NAMES: [ListFilter['priority'], string][] = [['high', 'High'], ['medium', 'Medium'], ['low', 'Low'], ['none', 'None']]
const DUE_NAMES: [ListFilter['due'], string][] = [['none', 'No due date'], ['overdue', 'Overdue'], ['today', 'Today'], ['set', 'Has a due date']]

/** The quick filters and the search box above a list's tasks. */
export function ListFilters({ filter, onFilter, plans, shown, total, choices, children, words, onWords, onAdvanced }: ListFiltersProps): JSX.Element {
  const searching = (words ?? '').trim() !== ''
  const planOptions = choices?.plans ?? plans ?? []
  const priorities = PRIORITY_NAMES.filter(([v]) => choices === undefined || (choices.priorities as string[]).includes(v))
  const dues = DUE_NAMES.filter(([v]) => choices === undefined || (choices.dues as string[]).includes(v))
  const set = (part: Partial<ListFilter>) => onFilter({ ...filter, ...part })
  return (
    <div className="planned-tools list-filters">
      {onWords !== undefined && (
        <div className="field">
          <label htmlFor="filter-words">Search this list</label>
          <input id="filter-words" type="search" autoComplete="off" value={words ?? ''} onChange={(e) => onWords(e.target.value)} />
        </div>
      )}
      {plans !== undefined && (
        <div className="field">
          <label htmlFor="filter-plan">Filter: Focus plan</label>
          <select id="filter-plan" value={filter.plan} onChange={(e) => set({ plan: e.target.value })}>
            <option value="all">All</option>
            {(choices === undefined || choices.noPlan) && <option value="none">No Focus plan</option>}
            {planOptions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      )}
      {plans !== undefined && (
        <div className="field">
          <label htmlFor="filter-priority">Filter: Priority</label>
          <select id="filter-priority" value={filter.priority} onChange={(e) => set({ priority: e.target.value as ListFilter['priority'] })}>
            <option value="all">All</option>
            {priorities.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
          </select>
        </div>
      )}
      <div className="field">
        <label htmlFor="filter-due">Filter: Due date</label>
        <select id="filter-due" value={filter.due} onChange={(e) => set({ due: e.target.value as ListFilter['due'] })}>
          <option value="all">All</option>
          {dues.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
        </select>
      </div>
      {children}
      {onAdvanced !== undefined && <button type="button" className="secondary" onClick={onAdvanced}>Advanced search on this list</button>}
      {(isFiltered(filter) || searching) && (
        <p>
          {'Showing ' + shown + ' of ' + total + (total === 1 ? ' task.' : ' tasks.')}{' '}
          <button type="button" className="secondary" onClick={() => { onFilter(NO_FILTER); onWords?.('') }}>Clear filters</button>
        </p>
      )}
    </div>
  )
}
