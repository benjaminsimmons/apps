# planner ListFilters.tsx

**File:** `src/planner/ListFilters.tsx`
**Tests:** `tests/planner-ListFilters-note.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/listFilter.ts`, `src/planner/FilterNote.tsx`

## Purpose
The quick filters for a list's tasks, kept in this browser for each list. Also tested through `ListPage` (`tests/planner-ListPage.test.tsx`, `tests/planner-ListPage-hideDone.test.tsx` and `tests/planner-ListPage-filtersFolded.test.tsx`).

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
  /** True when the page shows the Showing line itself, outside this row; the row then leaves it out. */
  noteOutside?: boolean
}

export function ListFilters(props: ListFiltersProps): JSX.Element
```

## Rules
- **filters**: Focus plan and Priority only with the planning extras on; Due date always; "Showing N of M" and Clear filters while a filter is on (see note).
- **choices** ("Filters on a list should be filled with only options set on the list eg focus filter only includes docs plan entered on tasks on the list"): with `choices`, the Focus plan drop-down lists `choices.plans` and shows No Focus plan only when `choices.noPlan`, and Priority and Due date offer only `choices.priorities` and `choices.dues`, each after All and in the usual order. Without it every choice is offered.
- **row-extra** ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"): `children`, when given, shows inside the same `<div className="planned-tools list-filters">`, after the Due date field and before the Showing line. Without it nothing more shows.

These rules are for "Filters should be included in the expandable and collapsible list option to save space on screen":
- **note**: while `isFiltered(filter)` is true and `noteOutside` is not true, the row ends, after `children`, with `<FilterNote shown={shown} total={total} onClear={() => onFilter(NO_FILTER)} />`, so the line is written once, in `FilterNote.tsx`, and this file no longer writes its own `<p>`. Clear filters calls `onFilter(NO_FILTER)` and nothing else. With no filter on there is no line.
- **note-outside**: with `noteOutside` true the row never shows the Showing line, filter on or not; every field and `children` show as before. The list page then shows the line itself, outside List options.
- **note-edits**: make exactly these 4 edits to the current file and change nothing else in it.
  Replace exactly
  ```tsx
import { NO_FILTER, isFiltered, readFilters, type FilterChoices, type ListFilter } from './listFilter.ts'
  ```
  with exactly
  ```tsx
import { NO_FILTER, isFiltered, readFilters, type FilterChoices, type ListFilter } from './listFilter.ts'
import { FilterNote } from './FilterNote.tsx'
  ```
  Then replace exactly
  ```tsx
  children?: ReactNode
}
  ```
  with exactly
  ```tsx
  children?: ReactNode
  /** True when the page shows the Showing line itself, outside this row; the row then leaves it out. */
  noteOutside?: boolean
}
  ```
  Then replace exactly
  ```tsx
export function ListFilters({ filter, onFilter, plans, shown, total, choices, children }: ListFiltersProps): JSX.Element {
  ```
  with exactly
  ```tsx
export function ListFilters({ filter, onFilter, plans, shown, total, choices, children, noteOutside }: ListFiltersProps): JSX.Element {
  ```
  Then replace exactly
  ```tsx
      {isFiltered(filter) && (
        <p>
          {'Showing ' + shown + ' of ' + total + (total === 1 ? ' task.' : ' tasks.')}{' '}
          <button type="button" className="secondary" onClick={() => onFilter(NO_FILTER)}>Clear filters</button>
        </p>
      )}
  ```
  with exactly
  ```tsx
      {isFiltered(filter) && noteOutside !== true && <FilterNote shown={shown} total={total} onClear={() => onFilter(NO_FILTER)} />}
  ```

## Shape
The row, top to bottom, with the extras on and everything given:
```tsx
<div className="planned-tools list-filters">
  <div className="field">{/* Filter: Focus plan */}</div>
  <div className="field">{/* Filter: Priority */}</div>
  <div className="field">{/* Filter: Due date */}</div>
  {children}
  {isFiltered(filter) && noteOutside !== true && <FilterNote shown={shown} total={total} onClear={() => onFilter(NO_FILTER)} />}
</div>
```

## Out of scope
Which tasks the filters let through, and what the extra controls do: `listFilter.ts` and the page that passes them. Where the row and the outside line show: `ListPage.tsx`. The line's wording: `FilterNote.tsx`.
