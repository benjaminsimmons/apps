# planner AreasEditor.tsx

**File:** `src/planner/AreasEditor.tsx`
**Tests:** `tests/planner-AreasEditor.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/shared/records.ts`

## Purpose
With the planning extras on, Settings shows this: make areas (such as Home and Work) and choose each list's area.

## Interface
```ts
import type { JSX } from 'react'
import type { PlannerData } from './types.ts'

export interface AreasEditorProps {
  data: PlannerData
  onAddArea: (name: string) => boolean
  onDeleteArea: (areaId: string) => void
  onListArea: (listId: string, areaId: string | null) => void
}

export function AreasEditor(props: AreasEditorProps): JSX.Element
```

## Rules
- **section**: a `<section aria-labelledby="areas-title">` with `<h3 id="areas-title">` reading `Areas` and a `<p>` reading `Group your lists, for example Home and Work.`
- **area-list**: a `<ul className="areas">` with one `<li>` per live area (not `deleted: true`): its name, then a `type="button"` button with `aria-label` `'Delete area: '` + the name, showing `Delete`, that calls `onDeleteArea(area.id)`.
- **new-area**: a `<form>` with a visible `<label htmlFor="new-area">` reading `New area`, `<input id="new-area" type="text" autoComplete="off">` and `<button type="submit">` reading `Add area`. Submitting calls `preventDefault()` and `onAddArea(text)`; the input empties only when that returns true.
- **list-areas**: `<h3>` reading `Which area each list is in`, then for each live list (`liveLists(data)`) a visible `<label htmlFor={'area-' + list.id}>` with the list's name and a `<select id={'area-' + list.id}>` whose value is the list's `areaId` or `''`, with the option `''` reading `No area` followed by one option per live area. Changing it calls `onListArea(list.id, value)`, with `''` passed as null.

## Out of scope
Renaming areas, ordering.
