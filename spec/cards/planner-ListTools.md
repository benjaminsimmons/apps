# planner ListTools.tsx

**File:** `src/planner/ListTools.tsx`
**Tests:** `tests/planner-ListTools.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/taskSort.ts`, `src/planner/listColours.ts`, `src/planner/listShow.ts`

## Purpose
"List options" under a list's heading: rename the list, pick its task layout, or delete it with a second click to confirm.

## Interface
```ts
import type { JSX } from 'react'
import type { Area, ListSort, PlannerList, TaskLayout } from './types.ts'
import { LIST_SORTS } from './taskSort.ts'

export interface ListToolsProps {
  list: PlannerList  // exactly this type: never narrow it with `& { layoutId?: string }`, since `layoutId` is `string | null` in types.ts
  onRename: (name: string) => boolean
  onDelete: () => void
  /** The task layouts to choose from; the layout picker shows only when this is given. */
  layouts?: TaskLayout[]
  onLayout?: (layoutId: string | null) => void
  /** The areas to move the list to, in order; the area picker shows only when this is given and not empty. */
  areas?: Area[]
  onArea?: (areaId: string | null) => void
  /** Saves how the list is sorted, null for the user's own order, and whether it runs the other way; Sort by shows only when this is given. */
  onSort?: (sort: ListSort | null, reverse: boolean) => void
  /** The Sort by choices after "My order"; the four plain sorts when left out. */
  sorts?: [ListSort, string][]
  /** Opens the page for selecting several tasks; its button shows only when this is given. */
  onSelect?: () => void
}

export function ListTools(props: ListToolsProps): JSX.Element
```

## Rules
- **folded**: a `<details className="list-tools">` with `<summary>` reading `List options`.
- **rename**: inside, a `<form className="list-rename">` holding a `<div className="field grow">` (with a visible `<label htmlFor="list-name">` reading `List name` and `<input id="list-name" type="text">` starting with the list's name), then `<button type="submit">` reading `Rename`, so the box and the button sit on one row like the add box. Submitting calls `preventDefault()` and `onRename(text)`. The box keeps the text as typed after a rename, trimmed when it worked; it never goes back to the old name (the old `props.list.name` is stale at that moment). When the rename works, a `<p role="status">` after the form reads `List renamed.`
- **layout**: only when `layouts` is given, between the rename form (and its status) and the delete controls: when `layouts` is empty, a `<p className="hint">` reading `Make task layouts in Settings to choose which fields this list's tasks show.`; otherwise a `<div className="field">` with a visible `<label htmlFor="list-layout">` reading `Task layout` and a `<select id="list-layout">` whose value is the list's `layoutId` when it names one of `layouts`, else `''`, with the option `''` reading `All fields` followed by one `<option value={layout.id}>` per layout showing its name. Changing it calls `onLayout` with the value, `''` passed as null (Planner: named task screen layouts you can switch).
- **move-to-area** ("Planner: move a list to another area from its List options"): only when `areas` is given and not empty, after the layout part and before the delete controls, a `<div className="field">` with a visible `<label htmlFor="list-area">` reading `Move to area` and a `<select id="list-area">` whose value is the list's `areaId` when it names one of `areas`, else `''`; the option `''` reads `No area`, then one option per area, in the order given, showing its name. Changing it calls `props.onArea?.(value || null)` and shows a `<p role="status">` reading `Moved to <area name>.`, or `Moved out of any area.` for `''`. The select keeps the picked value. Keep the message in its own state, `const [moved, setMoved] = useState<string | null>(null)`, set in the `onChange` and shown as `{moved !== null && <p role="status">{moved}</p>}` inside the area `<div className="field">`: it must stay after the list's `areaId` changes to the picked area, so never compare the picked value with `props.list.areaId` to decide whether to show it.
- **delete-confirm**: then a `<div className="list-delete">` that holds the delete controls. First a `<button type="button" className="danger">` reading `Delete list`. Clicking it does not delete; it shows a `<p>` reading `This deletes the list and all its tasks.` and a `<button type="button" className="danger">` reading `Yes, delete this list`, which calls `onDelete()`, and a `<button type="button" className="secondary">` reading `Keep it`, which hides the confirmation again. All of these sit inside the `div.list-delete`.
- **sort-more** ("Increase sorting options on all list by various sort orders"): Sort by lists `sorts` (the four plain sorts when left out). While the list has a sort, a `Reverse order` check box (`role="switch"`) follows it, ticked when `sortReverse` is true. Changing either calls `onSort(sort, reverse)` with both values, so choosing another sort keeps Reverse order.
- **sort-select-cancel** ("Planner: sort a list by due date, importance, title or date added"): List options gets Sort by, Select tasks, and Cancel changes beside a changed name. Make exactly these 7 edits to the current file and change nothing else in it. The edits that other rules name are already in the file.
  Replace exactly
  ```tsx
import type { Area, PlannerList, TaskLayout } from './types.ts'
  ```
  with exactly
  ```tsx
import type { Area, ListSort, PlannerList, TaskLayout } from './types.ts'
import { LIST_SORTS } from './taskSort.ts'
  ```
  Then replace exactly
  ```tsx
  onArea?: (areaId: string | null) => void
}
  ```
  with exactly
  ```tsx
  onArea?: (areaId: string | null) => void
  /** Saves how the list is sorted, null for the user's own order; Sort by shows only when this is given. */
  onSort?: (sort: ListSort | null) => void
  /** Opens the page for selecting several tasks; its button shows only when this is given. */
  onSelect?: () => void
}
  ```
  Then replace exactly
  ```tsx
  const [renamed, setRenamed] = useState(false)
  ```
  with exactly
  ```tsx
  const [renamed, setRenamed] = useState(false)
  const [savedName, setSavedName] = useState(props.list.name)
  ```
  Then replace exactly
  ```tsx
      setName(name.trim())
  ```
  with exactly
  ```tsx
      setName(name.trim())
      setSavedName(name.trim())
  ```
  Then replace exactly
  ```tsx
        <button type="submit">Rename</button>
      </form>
  ```
  with exactly
  ```tsx
        <button type="submit">Rename</button>
        {name !== savedName && <button type="button" className="secondary" onClick={() => setName(savedName)}>Cancel changes</button>}
      </form>
  ```
  Then replace exactly
  ```tsx
      {props.layouts !== undefined && (
  ```
  with exactly
  ```tsx
      {props.onSort !== undefined && (
        <div className="field">
          <label htmlFor="list-sort">Sort by</label>
          <select id="list-sort" value={props.list.sort ?? ''} onChange={(e) => props.onSort?.((e.target.value || null) as ListSort | null)}>
            <option value="">My order</option>
            {LIST_SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      )}
      {props.layouts !== undefined && (
  ```
  Then replace exactly
  ```tsx
      <div className="list-delete">
  ```
  with exactly
  ```tsx
      {props.onSelect !== undefined && <button type="button" className="secondary select-open" onClick={props.onSelect}>Select tasks</button>}
      <div className="list-delete">
  ```

- **duplicate** ("Planner: duplicate a list"): with `onDuplicate`, a `<button type="button" className="secondary">` reading `Duplicate list` follows Select tasks and calls it.
- **print** ("Planner: print a list"): with `onPrint`, a `<button type="button" className="secondary">` reading `Print list` follows Select tasks and calls it.
- **colour** ("Planner: a colour theme for each list"): with `onColour`, after Sort by, a `<div className="field">` with `<label htmlFor="list-colour">Colour</label>` and `<select id="list-colour">` set to `listColour(list) ?? ''`: `No colour` (`''`) then each of `LIST_COLOURS`. Changing it calls `onColour(value || null)`.
- **show** ("Grid view should be available on all lists"): with `onShow`, before Sort by, a `<fieldset className="choices">` with the legend "Show as" and two radios named `list-show`, "List" and "Grid", checked by `listShow(props.list)`; choosing one calls `onShow('list')` or `onShow('grid')`.
## Shape
```tsx
<details className="list-tools">
  <summary>List options</summary>
  <form className="list-rename" onSubmit={rename}>
    <div className="field grow">
      <label htmlFor="list-name">List name</label>
      <input id="list-name" type="text" value={name} onChange={(e) => setName(e.target.value)} />
    </div>
    <button type="submit">Rename</button>
  </form>
  {/* the status, then the layout picker (see the layout rule) */}
  <div className="list-delete">
    {confirming ? (
      <>
        <p>This deletes the list and all its tasks.</p>
        <button type="button" className="danger" onClick={props.onDelete}>Yes, delete this list</button>
        <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep it</button>
      </>
    ) : (
      <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete list</button>
    )}
  </div>
</details>
```

## Out of scope
Messages (the screen shows them), sharing lists.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { Area, ListColour, ListSort, PlannerList, TaskLayout } from './types.ts'
=======
import type { Area, ListColour, ListShow, ListSort, PlannerList, TaskLayout } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { LIST_COLOURS, listColour } from './listColours.ts'

=======
import { LIST_COLOURS, listColour } from './listColours.ts'
import { listShow } from './listShow.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  onColour?: (colour: ListColour | null) => void
}
=======
  onColour?: (colour: ListColour | null) => void
  /** Saves whether the list shows as a list or a grid; Show as shows only when this is given. */
  onShow?: (show: ListShow) => void
}
>>>>>>> REPLACE
<<<<<<< SEARCH
      {renamed && <p role="status">List renamed.</p>}
      {props.onSort !== undefined && (
=======
      {renamed && <p role="status">List renamed.</p>}
      {props.onShow !== undefined && (
        <fieldset className="choices">
          <legend>Show as</legend>
          <label className="check"><input type="radio" name="list-show" checked={listShow(props.list) === 'list'} onChange={() => props.onShow?.('list')} />List</label>
          <label className="check"><input type="radio" name="list-show" checked={listShow(props.list) === 'grid'} onChange={() => props.onShow?.('grid')} />Grid</label>
        </fieldset>
      )}
      {props.onSort !== undefined && (
>>>>>>> REPLACE
```
