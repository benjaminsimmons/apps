# planner ListFilters.tsx

**File:** `src/planner/ListFilters.tsx`
**Tests:** none
**Depends on:** `src/planner/types.ts`, `src/planner/listFilter.ts`

## Purpose
The quick filters above a list's tasks, kept in this browser for each list. Tested through `ListPage` (`tests/planner-ListPage.test.tsx` and `tests/planner-ListPage-hideDone.test.tsx`).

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
}

export function ListFilters(props: ListFiltersProps): JSX.Element
```

## Rules
- **filters**: Focus plan and Priority only with the planning extras on; Due date always; "Showing N of M" and Clear filters while a filter is on.

- **choices** ("Filters on a list should be filled with only options set on the list eg focus filter only includes docs plan entered on tasks on the list"): with `choices`, the Focus plan drop-down lists `choices.plans` and shows No Focus plan only when `choices.noPlan`, and Priority and Due date offer only `choices.priorities` and `choices.dues`, each after All and in the usual order. Without it every choice is offered.

- **row-extra** ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"): `children`, when given, shows inside the same `<div className="planned-tools list-filters">`, after the Due date field and before the "Showing N of M" line. Without it nothing more shows. Clear filters still calls `onFilter(NO_FILTER)` and nothing else.

## Out of scope
Which tasks the filters let through, and what the extra controls do: `listFilter.ts` and the page that passes them.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { useState, type JSX } from 'react'
=======
import { useState, type JSX, type ReactNode } from 'react'
>>>>>>> REPLACE
<<<<<<< SEARCH
  choices?: FilterChoices
}
=======
  choices?: FilterChoices
  /** More controls for the same row, such as the Hide completed tasks switch; shown after Due date. */
  children?: ReactNode
}
>>>>>>> REPLACE
<<<<<<< SEARCH
export function ListFilters({ filter, onFilter, plans, shown, total, choices }: ListFiltersProps): JSX.Element {
=======
export function ListFilters({ filter, onFilter, plans, shown, total, choices, children }: ListFiltersProps): JSX.Element {
>>>>>>> REPLACE
<<<<<<< SEARCH
      </div>
      {isFiltered(filter) && (
=======
      </div>
      {children}
      {isFiltered(filter) && (
>>>>>>> REPLACE
```
