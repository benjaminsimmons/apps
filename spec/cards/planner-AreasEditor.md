# planner AreasEditor.tsx

**File:** `src/planner/AreasEditor.tsx`
**Tests:** `tests/planner-AreasEditor.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/planner/focus.ts`, `src/planner/useDragOrder.ts`, `src/shared/records.ts`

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
  /** Archives an area (`on` true) or brings it back (`on` false). */
  onArchiveArea: (areaId: string, on: boolean) => void
  /** Renames an area; true when the new name was saved. */
  onRenameArea: (areaId: string, name: string) => boolean
  /** Saves a new order for the areas, every live area's id once. */
  onOrderAreas: (ids: string[]) => void
  /** True when the setting "Show move up and down buttons" is on. */
  moveButtons?: boolean
}

export function AreasEditor(props: AreasEditorProps): JSX.Element
```

## Rules
- **imports**: the file's imports are exactly these, and no others:
  ```ts
  import { useState } from 'react'
  import type { JSX } from 'react'
  import type { PlannerData } from './types.ts'
  import { liveLists } from './views.ts'
  import { liveAreas } from './focus.ts'
  import { useDragOrder } from './useDragOrder.ts'
  ```
  `liveLists` comes from `./views.ts` and `liveAreas` from `./focus.ts`; never import `liveLists` from `./focus.ts`.
- **section**: a `<section aria-labelledby="areas-title">` with `<h3 id="areas-title">` reading `Areas` and a `<p>` reading `Group your lists, for example Home and Work. Tick Archived to fold an area's lists away at the bottom of the menu; their tasks then show only on their own list's page.`
- **area-list**: a `<ul className="areas">` with one `<li>` per live area (not `deleted: true`): its name, then a `type="button"` button with `aria-label` `'Delete area: '` + the name, showing `Delete`, that calls `onDeleteArea(area.id)`. Between the name and the Delete button comes `<label className="archived"><input type="checkbox" checked={area.archived === true} aria-label={'Archived: ' + area.name} onChange={(e) => { props.onArchiveArea(area.id, e.target.checked) }} /> Archived</label>`, so an area can be archived and brought back ("Allow lists to be grouped for example I may want to have a group called archive where I put this in so they're off the screen but I can restore them into an active group").
- **new-area**: a `<form>` with a visible `<label htmlFor="new-area">` reading `New area`, `<input id="new-area" type="text" autoComplete="off">` and `<button type="submit">` reading `Add area`. Submitting calls `preventDefault()` and `onAddArea(text)`; the input empties only when that returns true.
- **list-area-rows**: each list's row is written exactly
  ```tsx
  <div key={list.id}>
    <label htmlFor={'area-' + list.id}>{list.name}</label>
    <select id={'area-' + list.id} value={list.areaId ?? ''} onChange={(e) => props.onListArea(list.id, e.target.value || null)}>…</select>
  </div>
  ```
  The `<label>` holds only the list's name and is never wrapped around the `<select>`, so its name is the list's name alone.
- **list-areas**: `<h3>` reading `Which area each list is in`, then for each live list (`liveLists(data)`) a visible `<label htmlFor={'area-' + list.id}>` with the list's name and a `<select id={'area-' + list.id}>` whose value is the list's `areaId` or `''`, with the option `''` reading `No area` followed by one option per live area. Changing it calls `onListArea(list.id, value)`, with `''` passed as null.

- **area-order** ("Areas for grouping lists should be sortable"): the areas, in the `ul.areas` and in every list's `select`, are `liveAreas(props.data)` from `focus.ts`, in that order. Never `props.data.areas` directly.
- **rename-area** ("Areas Should be editable names"): each area's `<li>` starts with `<form className="area-rename">` holding `<input type="text" name="name" autoComplete="off" defaultValue={area.name} aria-label={'Area name: ' + area.name} />` and `<button type="submit" className="secondary" aria-label={'Rename area: ' + area.name}>Rename</button>`; give the form `key={area.id + ':' + area.name}` so it shows a new name once saved. Submitting calls `preventDefault()` and `props.onRenameArea(area.id, text)` with the input's text; when that returns true a `<p role="status">` reading `Area renamed.` shows after the `ul.areas`. The name is no longer shown as plain text.
- **drag-areas**: each area's `<li>` takes `useDragOrder(ids, props.onOrderAreas, 'area').rowProps(area.id)` (from `useDragOrder.ts`), where `ids` is the shown areas' ids; the row the dragged one is over (and not itself) has `className="drop-target"`.
- **move-area-buttons**: only when `props.moveButtons` is true, each area's `<li>` ends with a `type="button"` button `aria-label={'Move up: ' + area.name}` showing `↑` (not on the first area) and one `aria-label={'Move down: ' + area.name}` showing `↓` (not on the last); each calls `props.onOrderAreas` with the shown ids, that area swapped with the one above or below.
- **colours-and-cancel** ("Setting page has buttons too big for rename and delete of areas and inconsistent colour"): Delete is red and the other buttons grey, and a changed name can be put back with Cancel changes (a reset button, so the box goes back to its `defaultValue`). Make exactly these 8 edits to the current file and change nothing else in it. The edits that other rules name are already in the file.
  Replace exactly
  ```tsx
  const [renameStatus, setRenameStatus] = useState(false)
  ```
  with exactly
  ```tsx
  const [renameStatus, setRenameStatus] = useState(false)
  const [changed, setChanged] = useState<string[]>([])
  const unchange = (areaId: string) => { setChanged((old) => old.filter((id) => id !== areaId)) }
  ```
  Then replace exactly
  ```tsx
              className="area-rename"
  ```
  with exactly
  ```tsx
              className="area-rename"
              onReset={() => unchange(area.id)}
  ```
  Then replace exactly
  ```tsx
                  setRenameStatus(true)
  ```
  with exactly
  ```tsx
                  setRenameStatus(true)
                  unchange(area.id)
  ```
  Then replace exactly
  ```tsx
                aria-label={'Area name: ' + area.name}
              />
  ```
  with exactly
  ```tsx
                aria-label={'Area name: ' + area.name}
                onChange={(e) => {
                  unchange(area.id)
                  if (e.target.value !== area.name) setChanged((old) => [...old, area.id])
                }}
              />
  ```
  Then replace exactly
  ```tsx
                Rename
              </button>
  ```
  with exactly
  ```tsx
                Rename
              </button>
              {changed.includes(area.id) && (
                <button type="reset" className="secondary" aria-label={'Cancel changes: ' + area.name}>Cancel changes</button>
              )}
  ```
  Then replace exactly
  ```tsx
              type="button"
              aria-label={`Delete area: ${area.name}`}
  ```
  with exactly
  ```tsx
              type="button"
              className="danger"
              aria-label={`Delete area: ${area.name}`}
  ```
  Then replace exactly
  ```tsx
                    type="button"
                    aria-label={'Move up: ' + area.name}
  ```
  with exactly
  ```tsx
                    type="button"
                    className="secondary"
                    aria-label={'Move up: ' + area.name}
  ```
  Then replace exactly
  ```tsx
                    type="button"
                    aria-label={'Move down: ' + area.name}
  ```
  with exactly
  ```tsx
                    type="button"
                    className="secondary"
                    aria-label={'Move down: ' + area.name}
  ```

## Out of scope
The menu's own order of area groups (that is `Sidebar.tsx`).
