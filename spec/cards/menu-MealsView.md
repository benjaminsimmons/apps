# menu MealsView.tsx

**File:** `src/menu/MealsView.tsx`
**Tests:** `tests/menu-MealsView.test.tsx`
**Depends on:** `src/menu/types.ts`, `src/menu/suggest.ts`, `src/menu/SuggestMeals.tsx`

## Purpose
The list of every meal, each a link to its page with how many ingredients it has, and a box to add a new meal.

## Interface
```ts
import type { JSX } from 'react'
import type { Meal } from './types.ts'
import type { SuggestedMeal } from './suggest.ts'

export interface MealsViewProps {
  /** Already in order (`liveMeals`). */
  meals: Meal[]
  /** True when the meal was added (the page then opens it). */
  onAdd: (name: string) => boolean
  /** Asks Gemini for meals; null when there is no Gemini key. */
  suggest: ((text: string) => Promise<SuggestedMeal[]>) | null
  /** True when the suggested meal was added. */
  onAddSuggested: (meal: SuggestedMeal) => boolean
  /** The food preferences a meal clashes with (`clashes` in `./prefs.ts`); none are shown when not given. */
  clashes?: (meal: Meal) => string[]
}

export function MealsView(props: MealsViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Meals` and `<p className="subtitle">` reading `Your meals, each with what it needs. Pick seven of them for the week under Pick meals.`
- **add**: then a `<form className="add-meal">` holding a `<div className="field grow">` with a visible `<label htmlFor="new-meal">` reading `New meal` and `<input id="new-meal" type="text" autoComplete="off">`, then `<button type="submit">` reading `Add meal`. Submitting calls `preventDefault()` and `onAdd(text)`; the box is emptied only when that returns true.
- **suggest**: right after the form, `<SuggestMeals suggest={props.suggest} onAdd={props.onAddSuggested} />`.
- **empty**: with no meals, a `<p className="empty">` reading `No meals yet. Add your first one above.`
- **list**: otherwise a `<ul className="meal-list">` with one `<li>` per meal, in the order given, holding one link to `'#/menu/meal/' + encodeURIComponent(meal.id)` with `<span className="name">` with the meal's name and `<span className="count">` reading `1 ingredient` or `n ingredients` (`0 ingredients` for none).
- **clash**: after the count, inside the link, when `props.clashes` is given and gives any entries for the meal, `<span className="clash">` reading `'Clashes with: ' + list.join(', ')`; nothing otherwise.

## Shape
```tsx
<section aria-labelledby="view-title">
  <h1 id="view-title">Meals</h1>
  <p className="subtitle">Your meals, each with what it needs. Pick seven of them for the week under Pick meals.</p>
  <form className="add-meal" onSubmit={submit}>
    <div className="field grow">
      <label htmlFor="new-meal">New meal</label>
      <input id="new-meal" type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
    </div>
    <button type="submit">Add meal</button>
  </form>
  <SuggestMeals suggest={props.suggest} onAdd={props.onAddSuggested} />
  {props.meals.length === 0 ? <p className="empty">No meals yet. Add your first one above.</p> : (
    <ul className="meal-list">
      {props.meals.map((m) => (
        <li key={m.id}>
          <a href={'#/menu/meal/' + encodeURIComponent(m.id)}>
            <span className="name">{m.name}</span>
            <span className="count">{m.ingredients.length === 1 ? '1 ingredient' : m.ingredients.length + ' ingredients'}</span>
            {clashText(m) !== '' && <span className="clash">{clashText(m)}</span>}
          </a>
        </li>
      ))}
    </ul>
  )}
</section>
```
with `const clashText = (m: Meal): string => { const list = props.clashes === undefined ? [] : props.clashes(m); return list.length === 0 ? '' : 'Clashes with: ' + list.join(', ') }` inside the function,
`const [name, setName] = useState('')`, `const submit = (event: FormEvent) => { event.preventDefault(); if (props.onAdd(name)) setName('') }`
and `import { useState, type FormEvent, type JSX } from 'react'`, `import { SuggestMeals } from './SuggestMeals.tsx'`, `import type { Meal } from './types.ts'`, `import type { SuggestedMeal } from './suggest.ts'`.

## Out of scope
Opening the new meal (the page does that), sorting.
