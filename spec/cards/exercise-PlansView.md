# exercise PlansView.tsx

**File:** `src/exercise/PlansView.tsx`
**Tests:** `tests/exercise-PlansView.test.tsx`
**Depends on:** `src/exercise/types.ts`, `src/exercise/views.ts`

## Purpose
The list of weekly plans, each a link to its page with how many days a week it has and whether it is in use, and
a box to make a new plan. The page puts the Gemini draft box under the list (as `children`).

## Interface
```ts
import type { JSX, ReactNode } from 'react'
import type { Plan } from './types.ts'

export interface PlansViewProps {
  /** Already in order (`livePlans`). */
  plans: Plan[]
  /** True when the plan was made (the page then opens it). */
  onAdd: (name: string) => boolean
  /** Shown last, after the list. */
  children?: ReactNode
}

export function PlansView(props: PlansViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Plans` and `<p className="subtitle">` reading `A plan is a week of exercises. Plans in use show on the Today page.`
- **add**: then a `<form className="add-plan">` holding a `<div className="field grow">` with a visible `<label htmlFor="new-plan">` reading `New plan` and `<input id="new-plan" type="text" autoComplete="off">`, then `<button type="submit">` reading `Make plan`. Submitting calls `preventDefault()` and `onAdd(text)`; the box is emptied only when that returns true.
- **empty**: with no plans, a `<p className="empty">` reading `No plans yet. Make one above, or ` followed by `<a href="#/exercise/templates">start from a template</a>` and `.`
- **list**: otherwise a `<ul className="plan-list">` with one `<li>` per plan, in the order given, holding one link to `'#/exercise/plans/' + encodeURIComponent(plan.id)` with `<span className="name">` with the plan's name, `<span className="in-use">` reading `In use` only when `plan.active`, and `<span className="count">` reading `planFacts(plan)`.
- **children**: `children` comes last in the section, after the list or the empty line.

## Shape
```tsx
import { useState, type FormEvent, type JSX, type ReactNode } from 'react'
import type { Plan } from './types.ts'
import { planFacts } from './views.ts'

<section aria-labelledby="view-title">
  <h1 id="view-title">Plans</h1>
  <p className="subtitle">A plan is a week of exercises. Plans in use show on the Today page.</p>
  <form className="add-plan" onSubmit={submit}>
    <div className="field grow">
      <label htmlFor="new-plan">New plan</label>
      <input id="new-plan" type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
    </div>
    <button type="submit">Make plan</button>
  </form>
  {props.plans.length === 0 ? <p className="empty">No plans yet. Make one above, or <a href="#/exercise/templates">start from a template</a>.</p> : (
    <ul className="plan-list">
      {props.plans.map((p) => (
        <li key={p.id}>
          <a href={'#/exercise/plans/' + encodeURIComponent(p.id)}>
            <span className="name">{p.name}</span>
            {p.active && <span className="in-use">In use</span>}
            <span className="count">{planFacts(p)}</span>
          </a>
        </li>
      ))}
    </ul>
  )}
  {props.children}
</section>
```
with `const [name, setName] = useState('')` and `const submit = (event: FormEvent) => { event.preventDefault(); if (props.onAdd(name)) setName('') }`.

## Out of scope
Opening the new plan (the page does that), sorting.
