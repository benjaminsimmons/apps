# planner ListSearch.tsx

**File:** `src/planner/ListSearch.tsx`
**Tests:** `tests/planner-ListSearch.test.tsx`
**Depends on:** none

## Purpose
The Search this list box, with the button that opens Advanced search beside it. A list's own page shows both above List options, so they stay in sight while the filters are folded away; the filters row on the page for selecting tasks shows the box alone.

## Interface
```ts
import type { JSX } from 'react'

export interface ListSearchProps {
  /** The words in the box; '' when it is empty. */
  words: string
  /** Called with the box's whole new text. */
  onWords: (words: string) => void
  /** Opens Advanced search from this list; its button shows only when this is given. */
  onAdvanced?: () => void
}

export function ListSearch(props: ListSearchProps): JSX.Element
```

## Rules
These rules are for "Filters should be included in the expandable and collapsible list option to save space on screen", and keep what "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box" added:
- **box**: `<div className="field">` holding `<label htmlFor="filter-words">` reading `Search this list` and `<input id="filter-words" type="search" autoComplete="off">` whose value is `words`. No `required` attribute. Each change calls `onWords` with the box's whole new text.
- **advanced**: when `onAdvanced` is given, a `<button type="button" className="secondary">` reading `Advanced search on this list` comes straight after the box's `<div>`. Clicking it calls `onAdvanced()` once. Without `onAdvanced` there is no button.

## Out of scope
The row around them, and which tasks the words let through: `ListPage.tsx` and `ListFilters.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'

export interface ListSearchProps {
  /** The words in the box; '' when it is empty. */
  words: string
  /** Called with the box's whole new text. */
  onWords: (words: string) => void
  /** Opens Advanced search from this list; its button shows only when this is given. */
  onAdvanced?: () => void
}

/** The Search this list box, with the button that opens Advanced search beside it. */
export function ListSearch({ words, onWords, onAdvanced }: ListSearchProps): JSX.Element {
  return (
    <>
      <div className="field">
        <label htmlFor="filter-words">Search this list</label>
        <input id="filter-words" type="search" autoComplete="off" value={words} onChange={(e) => onWords(e.target.value)} />
      </div>
      {onAdvanced !== undefined && <button type="button" className="secondary" onClick={onAdvanced}>Advanced search on this list</button>}
    </>
  )
}
```
