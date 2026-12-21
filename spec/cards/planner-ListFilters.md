# planner ListFilters.tsx

**File:** `src/planner/ListFilters.tsx`
**Tests:** none
**Depends on:** `src/planner/types.ts`, `src/planner/listFilter.ts`

## Purpose
The quick filters above a list's tasks, kept in this browser for each list. Tested through `ListPage`.

## Rules
- **filters**: Focus plan and Priority only with the planning extras on; Due date always; "Showing N of M" and Clear filters while a filter is on.

- **choices** ("Filters on a list should be filled with only options set on the list eg focus filter only includes docs plan entered on tasks on the list"): with `choices`, the Focus plan drop-down lists `choices.plans` and shows No Focus plan only when `choices.noPlan`, and Priority and Due date offer only `choices.priorities` and `choices.dues`, each after All and in the usual order. Without it every choice is offered.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { NO_FILTER, isFiltered, readFilters, type ListFilter } from './listFilter.ts'
=======
import { NO_FILTER, isFiltered, readFilters, type FilterChoices, type ListFilter } from './listFilter.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  total: number
}

/** The quick filters above a list's tasks. */
export function ListFilters({ filter, onFilter, plans, shown, total }: ListFiltersProps): JSX.Element {
=======
  total: number
  /** Only these choices are offered, besides All; every choice is offered when left out. */
  choices?: FilterChoices
}

const PRIORITY_NAMES: [ListFilter['priority'], string][] = [['high', 'High'], ['medium', 'Medium'], ['low', 'Low'], ['none', 'None']]
const DUE_NAMES: [ListFilter['due'], string][] = [['none', 'No due date'], ['overdue', 'Overdue'], ['today', 'Today'], ['set', 'Has a due date']]

/** The quick filters above a list's tasks. */
export function ListFilters({ filter, onFilter, plans, shown, total, choices }: ListFiltersProps): JSX.Element {
  const planOptions = choices?.plans ?? plans ?? []
  const priorities = PRIORITY_NAMES.filter(([v]) => choices === undefined || (choices.priorities as string[]).includes(v))
  const dues = DUE_NAMES.filter(([v]) => choices === undefined || (choices.dues as string[]).includes(v))
>>>>>>> REPLACE
<<<<<<< SEARCH
            <option value="none">No Focus plan</option>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
=======
            {(choices === undefined || choices.noPlan) && <option value="none">No Focus plan</option>}
            {planOptions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
>>>>>>> REPLACE
<<<<<<< SEARCH
            <option value="all">All</option><option value="high">High</option><option value="medium">Medium</option>
            <option value="low">Low</option><option value="none">None</option>
=======
            <option value="all">All</option>
            {priorities.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
>>>>>>> REPLACE
<<<<<<< SEARCH
          <option value="all">All</option><option value="none">No due date</option><option value="overdue">Overdue</option>
          <option value="today">Today</option><option value="set">Has a due date</option>
=======
          <option value="all">All</option>
          {dues.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
>>>>>>> REPLACE
```
