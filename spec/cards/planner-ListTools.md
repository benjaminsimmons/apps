# planner ListTools.tsx

**File:** `src/planner/ListTools.tsx`
**Tests:** `tests/planner-ListTools.test.tsx`
**Depends on:** `src/planner/types.ts`

## Purpose
"List options" under a list's heading: rename the list, or delete it with a second click to confirm.

## Interface
```ts
import type { JSX } from 'react'
import type { PlannerList } from './types.ts'

export function ListTools(props: { list: PlannerList; onRename: (name: string) => boolean; onDelete: () => void }): JSX.Element
```

## Rules
- **folded**: a `<details className="list-tools">` with `<summary>` reading `List options`.
- **rename**: inside, a `<form className="list-rename">` holding a `<div className="field grow">` (with a visible `<label htmlFor="list-name">` reading `List name` and `<input id="list-name" type="text">` starting with the list's name), then `<button type="submit">` reading `Rename`, so the box and the button sit on one row like the add box. Submitting calls `preventDefault()` and `onRename(text)`. The box keeps the text as typed after a rename, trimmed when it worked; it never goes back to the old name (the old `props.list.name` is stale at that moment). When the rename works, a `<p role="status">` after the form reads `List renamed.`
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
