# exercise PlanTools.tsx

**File:** `src/exercise/PlanTools.tsx`
**Tests:** `tests/exercise-PlanTools.test.tsx`
**Depends on:** `src/exercise/types.ts`

## Purpose
"Plan options" on a plan's page: rename the plan, copy it (to try changes without losing the original), or
delete it with a second click to confirm.

## Interface
```ts
import type { JSX } from 'react'
import type { Plan } from './types.ts'

export interface PlanToolsProps {
  plan: Plan
  /** True when the new name was saved. */
  onRename: (name: string) => boolean
  onCopy: () => void
  onDelete: () => void
}

export function PlanTools(props: PlanToolsProps): JSX.Element
```

## Rules
- **details**: a `<details className="list-tools">` with `<summary>` reading `Plan options`.
- **rename**: inside, a `<form className="list-rename">` holding a `<div className="field grow">` with a visible `<label htmlFor="plan-name">` reading `Plan name` and `<input id="plan-name" type="text" autoComplete="off">` starting from the plan's name, then `<button type="submit">` reading `Save name`. Submitting calls `preventDefault()` and `onRename(text)`; when that returns true, a `<p role="status">` after the form reads `Name saved.`
- **copy**: then `<div className="choices">` holding a `type="button"` button `Copy this plan` with `className="secondary"` that calls `onCopy`.
- **delete-confirm**: then a `<div className="list-delete">` holding a `type="button"` button `Delete plan` with `className="danger"`. Clicking it shows instead a `<p>` reading `Delete this plan? Your logged sets are kept.`, a `danger` button `Yes, delete this plan` that calls `onDelete`, and a `secondary` button `Keep it` that brings `Delete plan` back. All buttons except `Save name` are `type="button"`.

## Shape
```tsx
<details className="list-tools">
  <summary>Plan options</summary>
  <form className="list-rename" onSubmit={rename}>
    <div className="field grow">
      <label htmlFor="plan-name">Plan name</label>
      <input id="plan-name" type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
    </div>
    <button type="submit">Save name</button>
  </form>
  {saved && <p role="status">Name saved.</p>}
  <div className="choices">
    <button type="button" className="secondary" onClick={props.onCopy}>Copy this plan</button>
  </div>
  <div className="list-delete">
    {confirming ? (
      <>
        <p>Delete this plan? Your logged sets are kept.</p>
        <button type="button" className="danger" onClick={props.onDelete}>Yes, delete this plan</button>
        <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep it</button>
      </>
    ) : (
      <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete plan</button>
    )}
  </div>
</details>
```
`rename` is `(event: FormEvent) => { event.preventDefault(); setSaved(props.onRename(name)) }`, with `const [name, setName] = useState(props.plan.name)`, `const [saved, setSaved] = useState(false)`, `const [confirming, setConfirming] = useState(false)` and `import { useState, type FormEvent, type JSX } from 'react'`.

## Out of scope
Going to another page after a copy or delete (the page does that).
