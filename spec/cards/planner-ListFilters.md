# planner ListFilters.tsx

**File:** `src/planner/ListFilters.tsx`
**Tests:** `tests/planner-ListFilters.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/listFilter.ts`

## Purpose
The quick filters and the search box above a list's tasks; the filters are kept in this browser for each list.
Also tested through `ListPage` (`tests/planner-ListPage.test.tsx`, `tests/planner-ListPage-hideDone.test.tsx` and `tests/planner-ListPage-search.test.tsx`).

## Interface
```ts
import type { JSX, ReactNode } from 'react'
import type { FocusPlan } from './types.ts'
import type { FilterChoices, ListFilter } from './listFilter.ts'

/** A list's filter, kept in this browser for that list. */
export function useListFilter(listId: string): [ListFilter, (f: ListFilter) => void]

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

export function ListFilters(props: ListFiltersProps): JSX.Element
```

## Rules
- **filters**: Focus plan and Priority only with the planning extras on; Due date always; "Showing N of M" and Clear filters while a filter is on.
- **choices** ("Filters on a list should be filled with only options set on the list eg focus filter only includes docs plan entered on tasks on the list"): with `choices`, the Focus plan drop-down lists `choices.plans` and shows No Focus plan only when `choices.noPlan`, and Priority and Due date offer only `choices.priorities` and `choices.dues`, each after All and in the usual order. Without it every choice is offered.
- **row-extra** ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"): `children`, when given, shows inside the same `<div className="planned-tools list-filters">`, after the Due date field and before the Advanced search button and the "Showing N of M" line. Without it nothing more shows. Clear filters never changes what `children` show.

These rules are for "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box":
- **words-box**: when `onWords` is given, the row's first child is `<div className="field">` holding `<label htmlFor="filter-words">` reading `Search this list` and `<input id="filter-words" type="search" autoComplete="off">` whose value is `words` (or `''`). No `required` attribute. Each change calls `onWords` with the box's whole new text. Without `onWords` there is no box.
- **words-count**: the "Showing N of M" line and Clear filters show while `isFiltered(filter)` is true or `words`, trimmed, is not `''`. Words that are only spaces count as none. Clear filters calls `onFilter(NO_FILTER)` and, when `onWords` is given, `onWords('')`.
- **advanced-button**: when `onAdvanced` is given, a `<button type="button" className="secondary">` reading `Advanced search on this list` comes after `children` and before the "Showing N of M" line. Clicking it calls `onAdvanced()` once. Without `onAdvanced` there is no such button.

## Shape
The row, top to bottom, with the extras on and everything given:
```tsx
<div className="planned-tools list-filters">
  <div className="field">{/* Search this list */}</div>
  <div className="field">{/* Filter: Focus plan */}</div>
  <div className="field">{/* Filter: Priority */}</div>
  <div className="field">{/* Filter: Due date */}</div>
  {children}
  {onAdvanced !== undefined && <button type="button" className="secondary" onClick={onAdvanced}>Advanced search on this list</button>}
  {(isFiltered(filter) || searching) && (
    <p>
      {'Showing ' + shown + ' of ' + total + (total === 1 ? ' task.' : ' tasks.')}{' '}
      <button type="button" className="secondary" onClick={() => { onFilter(NO_FILTER); onWords?.('') }}>Clear filters</button>
    </p>
  )}
</div>
```
where `searching` is `(words ?? '').trim() !== ''`.

## Out of scope
Which tasks the filters and the words let through, and what the extra controls do: `listFilter.ts`, `views.ts` (`hasWords`) and the page that passes them.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  children?: ReactNode
}
=======
  children?: ReactNode
  /** The words in the Search this list box; '' when left out. */
  words?: string
  /** Called with the box's new text; the box shows only when this is given. */
  onWords?: (words: string) => void
  /** Opens Advanced search from this list; its button shows only when this is given. */
  onAdvanced?: () => void
}
>>>>>>> REPLACE
<<<<<<< SEARCH
/** The quick filters above a list's tasks. */
export function ListFilters({ filter, onFilter, plans, shown, total, choices, children }: ListFiltersProps): JSX.Element {
=======
/** The quick filters and the search box above a list's tasks. */
export function ListFilters({ filter, onFilter, plans, shown, total, choices, children, words, onWords, onAdvanced }: ListFiltersProps): JSX.Element {
  const searching = (words ?? '').trim() !== ''
>>>>>>> REPLACE
<<<<<<< SEARCH
    <div className="planned-tools list-filters">
      {plans !== undefined && (
=======
    <div className="planned-tools list-filters">
      {onWords !== undefined && (
        <div className="field">
          <label htmlFor="filter-words">Search this list</label>
          <input id="filter-words" type="search" autoComplete="off" value={words ?? ''} onChange={(e) => onWords(e.target.value)} />
        </div>
      )}
      {plans !== undefined && (
>>>>>>> REPLACE
<<<<<<< SEARCH
      {isFiltered(filter) && (
=======
      {onAdvanced !== undefined && <button type="button" className="secondary" onClick={onAdvanced}>Advanced search on this list</button>}
      {(isFiltered(filter) || searching) && (
>>>>>>> REPLACE
<<<<<<< SEARCH
          <button type="button" className="secondary" onClick={() => onFilter(NO_FILTER)}>Clear filters</button>
=======
          <button type="button" className="secondary" onClick={() => { onFilter(NO_FILTER); onWords?.('') }}>Clear filters</button>
>>>>>>> REPLACE
```
