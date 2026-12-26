# planner FilterNote.tsx

**File:** `src/planner/FilterNote.tsx`
**Tests:** `tests/planner-FilterNote.test.tsx`
**Depends on:** none

## Purpose
The line that says how many of a list's tasks its filters show, with a Clear filters button. The list page shows it
just under List options, so it stays in sight while the filters are folded away inside; on the page for selecting
tasks the filters row shows it at its end.

## Interface
```ts
import type { JSX } from 'react'

export interface FilterNoteProps {
  /** How many tasks the filters let through. */
  shown: number
  /** How many tasks there are before filtering. */
  total: number
  onClear: () => void
}

export function FilterNote(props: FilterNoteProps): JSX.Element
```

## Rules
- **line** ("Filters should be included in the expandable and collapsible list option to save space on screen"): a `<p className="filter-note">` whose text is `'Showing ' + shown + ' of ' + total + (total === 1 ? ' task.' : ' tasks.')`, then `{' '}`, then the Clear filters button. Examples: shown 1 of total 3 reads `Showing 1 of 3 tasks.`; 1 of 1 reads `Showing 1 of 1 task.`; 0 of 0 reads `Showing 0 of 0 tasks.`. No `role` attribute on the `<p>`.
- **clear**: the button is `<button type="button" className="secondary">` reading `Clear filters`. Clicking it calls `onClear()` once and does nothing else.

## Shape
```tsx
<p className="filter-note">
  {'Showing ' + shown + ' of ' + total + (total === 1 ? ' task.' : ' tasks.')}{' '}
  <button type="button" className="secondary" onClick={() => onClear()}>Clear filters</button>
</p>
```

## Out of scope
When the line shows, and what clearing does: `ListFilters.tsx` and `ListPage.tsx` decide both.
