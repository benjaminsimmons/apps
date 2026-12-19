# planner ListTools.tsx

**File:** `src/planner/ListTools.tsx`
**Tests:** `tests/planner-ListTools.test.tsx`
**Depends on:** `src/planner/types.ts`

## Purpose
"List options" under a list's heading: rename the list, pick its task layout, or delete it with a second click to confirm.

## Interface
```ts
import type { JSX } from 'react'
import type { Area, PlannerList, TaskLayout } from './types.ts'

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
}

export function ListTools(props: ListToolsProps): JSX.Element
```

## Rules
- **folded**: a `<details className="list-tools">` with `<summary>` reading `List options`.
- **rename**: inside, a `<form className="list-rename">` holding a `<div className="field grow">` (with a visible `<label htmlFor="list-name">` reading `List name` and `<input id="list-name" type="text">` starting with the list's name), then `<button type="submit">` reading `Rename`, so the box and the button sit on one row like the add box. Submitting calls `preventDefault()` and `onRename(text)`. The box keeps the text as typed after a rename, trimmed when it worked; it never goes back to the old name (the old `props.list.name` is stale at that moment). When the rename works, a `<p role="status">` after the form reads `List renamed.`
- **layout**: only when `layouts` is given, between the rename form (and its status) and the delete controls: when `layouts` is empty, a `<p className="hint">` reading `Make task layouts in Settings to choose which fields this list's tasks show.`; otherwise a `<div className="field">` with a visible `<label htmlFor="list-layout">` reading `Task layout` and a `<select id="list-layout">` whose value is the list's `layoutId` when it names one of `layouts`, else `''`, with the option `''` reading `All fields` followed by one `<option value={layout.id}>` per layout showing its name. Changing it calls `onLayout` with the value, `''` passed as null (Planner: named task screen layouts you can switch).
- **move-to-area** ("Planner: move a list to another area from its List options"): only when `areas` is given and not empty, after the layout part and before the delete controls, a `<div className="field">` with a visible `<label htmlFor="list-area">` reading `Move to area` and a `<select id="list-area">` whose value is the list's `areaId` when it names one of `areas`, else `''`; the option `''` reads `No area`, then one option per area, in the order given, showing its name. Changing it calls `props.onArea?.(value || null)` and shows a `<p role="status">` reading `Moved to <area name>.`, or `Moved out of any area.` for `''`. The select keeps the picked value. Keep the message in its own state, `const [moved, setMoved] = useState<string | null>(null)`, set in the `onChange` and shown as `{moved !== null && <p role="status">{moved}</p>}` inside the area `<div className="field">`: it must stay after the list's `areaId` changes to the picked area, so never compare the picked value with `props.list.areaId` to decide whether to show it.
- **delete-confirm**: then a `<div className="list-delete">` that holds the delete controls. First a `<button type="button" className="danger">` reading `Delete list`. Clicking it does not delete; it shows a `<p>` reading `This deletes the list and all its tasks.` and a `<button type="button" className="danger">` reading `Yes, delete this list`, which calls `onDelete()`, and a `<button type="button" className="secondary">` reading `Keep it`, which hides the confirmation again. All of these sit inside the `div.list-delete`.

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
