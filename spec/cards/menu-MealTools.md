# menu MealTools.tsx

**File:** `src/menu/MealTools.tsx`
**Tests:** `tests/menu-MealTools.test.tsx`
**Depends on:** `src/menu/types.ts`

## Purpose
"Meal options" on a meal's page: rename the meal, or delete it with a second click to confirm.

## Interface
```ts
import type { JSX } from 'react'
import type { Meal } from './types.ts'

export interface MealToolsProps {
  meal: Meal
  /** True when the new name was saved. */
  onRename: (name: string) => boolean
  onDelete: () => void
}

export function MealTools(props: MealToolsProps): JSX.Element
```

## Rules
- **details**: a `<details className="list-tools">` with `<summary>` reading `Meal options`.
- **rename**: inside, a `<form className="list-rename">` holding a `<div className="field grow">` with a visible `<label htmlFor="meal-name">` reading `Meal name` and `<input id="meal-name" type="text" autoComplete="off">` starting from the meal's name, then `<button type="submit">` reading `Save name`. Submitting calls `preventDefault()` and `onRename(text)`; when that returns true, a `<p role="status">` after the form reads `Name saved.`
- **delete-confirm**: then a `<div className="list-delete">` holding a `type="button"` button `Delete meal` with `className="danger"`. Clicking it shows instead a `<p>` reading `Delete this meal? It is also taken out of this week.`, a `danger` button `Yes, delete this meal` that calls `onDelete`, and a `secondary` button `Keep it` that brings `Delete meal` back. All buttons except `Save name` are `type="button"`.

## Shape
```tsx
<details className="list-tools">
  <summary>Meal options</summary>
  <form className="list-rename" onSubmit={rename}>
    <div className="field grow">
      <label htmlFor="meal-name">Meal name</label>
      <input id="meal-name" type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
    </div>
    <button type="submit">Save name</button>
  </form>
  {saved && <p role="status">Name saved.</p>}
  <div className="list-delete">
    {confirming ? (
      <>
        <p>Delete this meal? It is also taken out of this week.</p>
        <button type="button" className="danger" onClick={props.onDelete}>Yes, delete this meal</button>
        <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep it</button>
      </>
    ) : (
      <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete meal</button>
    )}
  </div>
</details>
```
`rename` is `(event: FormEvent) => { event.preventDefault(); setSaved(props.onRename(name)) }`, with `import { useState, type FormEvent, type JSX } from 'react'`.

## Out of scope
Going to another page after a delete (the page does that).
