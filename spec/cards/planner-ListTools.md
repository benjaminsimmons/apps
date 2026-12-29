# planner ListTools.tsx

**File:** `src/planner/ListTools.tsx`
**Tests:** `tests/planner-ListTools.test.tsx`, `tests/planner-ListTools-filters.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/taskSort.ts`, `src/planner/listColours.ts`, `src/planner/listShow.ts`

## Purpose
"List options" under a list's heading: the list's filters, then rename the list, pick how it shows and sorts, its colour and task layout, select, duplicate, print or export it, or delete it with a second click to confirm.

## Interface
```ts
import type { JSX, ReactNode } from 'react'
import type { Area, ListColour, ListShow, ListSort, PlannerList, TaskLayout } from './types.ts'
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
  /** Copies the list and its tasks still to do; Duplicate list shows only when this is given. */
  onDuplicate?: () => void
  /** Prints the list; Print list shows only when this is given. */
  onPrint?: () => void
  /** Downloads the list and its tasks as a file, or offers it to a phone's share sheet; its button shows only when this is given. */
  onExport?: () => void
  /** Saves the list's colour, null for none; Colour shows only when this is given. */
  onColour?: (colour: ListColour | null) => void
  /** Saves whether the list shows as a list or a grid; Show as shows only when this is given. */
  onShow?: (show: ListShow) => void
  /** The list's filters, shown first inside List options, so they fold away with it. */
  children?: ReactNode
}

export function ListTools(props: ListToolsProps): JSX.Element
```

## Rules
- **folded**: a `<details className="list-tools">` with `<summary>` reading `List options`. It starts closed.
- **rename**: inside, a `<form className="list-rename">` holding a `<div className="field grow">` (with a visible `<label htmlFor="list-name">` reading `List name` and `<input id="list-name" type="text">` starting with the list's name), then `<button type="submit">` reading `Rename`, so the box and the button sit on one row like the add box. Submitting calls `preventDefault()` and `onRename(text)`. The box keeps the text as typed after a rename, trimmed when it worked; it never goes back to the old name (the old `props.list.name` is stale at that moment). When the rename works, a `<p role="status">` after the form reads `List renamed.`
- **layout**: only when `layouts` is given, between the rename form (and its status) and the delete controls: when `layouts` is empty, a `<p className="hint">` reading `Make task layouts in Settings to choose which fields this list's tasks show.`; otherwise a `<div className="field">` with a visible `<label htmlFor="list-layout">` reading `Task layout` and a `<select id="list-layout">` whose value is the list's `layoutId` when it names one of `layouts`, else `''`, with the option `''` reading `All fields` followed by one `<option value={layout.id}>` per layout showing its name. Changing it calls `onLayout` with the value, `''` passed as null (Planner: named task screen layouts you can switch).
- **move-to-area** ("Planner: move a list to another area from its List options"): only when `areas` is given and not empty, after the layout part and before the delete controls, a `<div className="field">` with a visible `<label htmlFor="list-area">` reading `Move to area` and a `<select id="list-area">` whose value is the list's `areaId` when it names one of `areas`, else `''`; the option `''` reads `No area`, then one option per area, in the order given, showing its name. Changing it calls `props.onArea?.(value || null)` and shows a `<p role="status">` reading `Moved to <area name>.`, or `Moved out of any area.` for `''`. The select keeps the picked value. Keep the message in its own state, `const [moved, setMoved] = useState<string | null>(null)`, set in the `onChange` and shown as `{moved !== null && <p role="status">{moved}</p>}` inside the area `<div className="field">`: it must stay after the list's `areaId` changes to the picked area, so never compare the picked value with `props.list.areaId` to decide whether to show it.
- **delete-confirm**: last, a `<div className="list-delete">` that holds the delete controls. First a `<button type="button" className="danger">` reading `Delete list`. Clicking it does not delete; it shows a `<p>` reading `This deletes the list and all its tasks.` and a `<button type="button" className="danger">` reading `Yes, delete this list`, which calls `onDelete()`, and a `<button type="button" className="secondary">` reading `Keep it`, which hides the confirmation again. All of these sit inside the `div.list-delete`.
- **sort-select-cancel** ("Planner: sort a list by due date, importance, title or date added"): with `onSort`, after Show as, a `<div className="field">` with `<label htmlFor="list-sort">Sort by</label>` and `<select id="list-sort">` set to `props.list.sort ?? ''`: `My order` (`''`) then each sort. With `onSelect`, a `<button type="button" className="secondary select-open">` reading `Select tasks` follows the area part and calls it. In the rename form, while the box differs from the last name saved, a `<button type="button" className="secondary">` reading `Cancel changes` follows Rename and puts that saved name back in the box.
- **sort-more** ("Increase sorting options on all list by various sort orders"): Sort by lists `sorts` (the four plain sorts when left out). While the list has a sort, a `Reverse order` check box (`role="switch"`) follows it, ticked when `sortReverse` is true. Changing either calls `onSort(sort, reverse)` with both values, so choosing another sort keeps Reverse order.
- **duplicate** ("Planner: duplicate a list"): with `onDuplicate`, a `<button type="button" className="secondary">` reading `Duplicate list` follows Select tasks and calls it.
- **print** ("Planner: print a list"): with `onPrint`, a `<button type="button" className="secondary">` reading `Print list` follows Duplicate list and calls it.
- **colour** ("Planner: a colour theme for each list"): with `onColour`, after Sort by, a `<div className="field">` with `<label htmlFor="list-colour">Colour</label>` and `<select id="list-colour">` set to `listColour(list) ?? ''`: `No colour` (`''`) then each of `LIST_COLOURS`. Changing it calls `onColour(value || null)`.
- **show** ("Grid view should be available on all lists"): with `onShow`, before Sort by, a `<fieldset className="choices">` with the legend "Show as" and two radios named `list-show`, "List" and "Grid", checked by `listShow(props.list)`; choosing one calls `onShow('list')` or `onShow('grid')`.
- **export** ("Export a list to json to email its details"): with `onExport`, a secondary button "Export this list" right after Print list calls it.

These rules are for "Filters should be included in the expandable and collapsible list option to save space on screen":
- **filters-inside**: `children`, when given, shows inside the `<details className="list-tools">` straight after its `<summary>` and before the rename form, with no wrapper of its own, so it folds away with List options. Without it the rename form follows the summary as before. The summary still reads exactly `List options`.
- **filters-edits**: make exactly these 3 edits to the current file and change nothing else in it.
  Replace exactly
  ```tsx
import type { JSX } from 'react'
  ```
  with exactly
  ```tsx
import type { JSX, ReactNode } from 'react'
  ```
  Then replace exactly
  ```tsx
  onShow?: (show: ListShow) => void
}
  ```
  with exactly
  ```tsx
  onShow?: (show: ListShow) => void
  /** The list's filters, shown first inside List options, so they fold away with it. */
  children?: ReactNode
}
  ```
  Then replace exactly
  ```tsx
      <summary>List options</summary>
  ```
  with exactly
  ```tsx
      <summary>List options</summary>
      {props.children}
  ```

## Shape
```tsx
<details className="list-tools">
  <summary>List options</summary>
  {props.children}
  <form className="list-rename" onSubmit={rename}>
    <div className="field grow">
      <label htmlFor="list-name">List name</label>
      <input id="list-name" type="text" value={name} onChange={(e) => setName(e.target.value)} />
    </div>
    <button type="submit">Rename</button>
    {/* Cancel changes, while the box differs from the saved name */}
  </form>
  {/* the status, Show as, Sort by and Reverse order, Colour, the layout picker, the area picker,
      then Select tasks, Duplicate list, Print list and Export this list (see their rules) */}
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
Messages (the screen shows them), sharing lists, what the filters do (`ListFilters.tsx`), and the Showing line outside List options (`ListPage.tsx`).
