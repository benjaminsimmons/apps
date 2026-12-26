# planner ListFilters.tsx

**File:** `src/planner/ListFilters.tsx`
**Tests:** `tests/planner-ListFilters.test.tsx`, `tests/planner-ListFilters-note.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/listFilter.ts`, `src/planner/FilterNote.tsx`, `src/planner/ListSearch.tsx`

## Purpose
The quick filters for a list's tasks, kept in this browser for each list, with the search box first in the row on the page for selecting tasks.
Also tested through `ListPage` (`tests/planner-ListPage.test.tsx`, `tests/planner-ListPage-hideDone.test.tsx`, `tests/planner-ListPage-search.test.tsx` and `tests/planner-ListPage-filtersFolded.test.tsx`).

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
  /** True when the page shows the Showing line itself, outside this row; the row then leaves it out. */
  noteOutside?: boolean
}

export function ListFilters(props: ListFiltersProps): JSX.Element
```

## Rules
- **filters**: Focus plan and Priority only with the planning extras on; Due date always; the Showing line as in **note**.
- **choices** ("Filters on a list should be filled with only options set on the list eg focus filter only includes docs plan entered on tasks on the list"): with `choices`, the Focus plan drop-down lists `choices.plans` and shows No Focus plan only when `choices.noPlan`, and Priority and Due date offer only `choices.priorities` and `choices.dues`, each after All and in the usual order. Without it every choice is offered.
- **row-extra** ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"): `children`, when given, shows inside the same `<div className="planned-tools list-filters">`, after the Due date field and before the Showing line. Without it nothing more shows. Clear filters never changes what `children` show.

This rule is for "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box":
- **words-box**: when `onWords` is given, the row's first child is `<ListSearch words={words ?? ''} onWords={onWords} />`, the Search this list box. Without `onWords` there is no box. The row never has the Advanced search button: `ListPage.tsx` shows that beside the box on a list's own page.

These rules are for "Filters should be included in the expandable and collapsible list option to save space on screen":
- **note**: while `isFiltered(filter)` is true or `words`, trimmed, is not `''`, and `noteOutside` is not true, the row ends, after `children`, with `FilterNote`. Its Clear filters calls `onFilter(NO_FILTER)` and, when `onWords` is given, `onWords('')`. Words that are only spaces count as none. Otherwise there is no line.
- **note-outside**: with `noteOutside` true the row never shows the Showing line, filter on or not; every field and `children` show as before. The list page then shows the line itself, outside List options.

## Shape
The row, top to bottom, with the extras on and everything given:
```tsx
<div className="planned-tools list-filters">
  {onWords !== undefined && <ListSearch words={words ?? ''} onWords={onWords} />}
  <div className="field">{/* Filter: Focus plan */}</div>
  <div className="field">{/* Filter: Priority */}</div>
  <div className="field">{/* Filter: Due date */}</div>
  {children}
  {(isFiltered(filter) || searching) && noteOutside !== true && <FilterNote shown={shown} total={total} onClear={() => { onFilter(NO_FILTER); onWords?.('') }} />}
</div>
```

## Out of scope
Which tasks the filters and the words let through, and what the extra controls do: `listFilter.ts`, `views.ts` (`hasWords`) and the page that passes them. Where the row and the outside line show: `ListPage.tsx`. The line's wording: `FilterNote.tsx`.
