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
  /** Marks a meal as a favourite (true) or not; no star buttons when not given. */
  onFavourite?: (mealId: string, on: boolean) => void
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
- **favourites**: when `onFavourite` is given, each `<li>` ends, after the link, with `<button type="button" className="fav" aria-pressed={favourite} aria-label={'Favourite: ' + name}>` showing `★` for a favourite and `☆` otherwise; pressing it calls `onFavourite(id, !favourite)`. When any meal is a favourite, a `<div className="check">` with a checkbox `only-favourites` labelled `Only favourites` comes before the list; ticked, only the favourites are listed ("Menu planner: favourite meals").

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

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  clashes?: (meal: Meal) => string[]
}
=======
  clashes?: (meal: Meal) => string[]
  /** Marks a meal as a favourite (true) or not; no star buttons when not given. */
  onFavourite?: (mealId: string, on: boolean) => void
}
>>>>>>> REPLACE
<<<<<<< SEARCH
  const [name, setName] = useState('')
  
=======
  const [name, setName] = useState('')
  const [onlyFavourites, setOnlyFavourites] = useState(false)
  const hasFavourites = props.meals.some((m) => m.favourite === true)
  const shown = hasFavourites && onlyFavourites ? props.meals.filter((m) => m.favourite === true) : props.meals
  const onFavourite = props.onFavourite
  
>>>>>>> REPLACE
<<<<<<< SEARCH
      ) : (
        <ul className="meal-list">
          {props.meals.map((m) => (
=======
      ) : (
        <>
        {hasFavourites && (
          <div className="check">
            <input id="only-favourites" type="checkbox" checked={onlyFavourites} onChange={(e) => setOnlyFavourites(e.target.checked)} />
            <label htmlFor="only-favourites">Only favourites</label>
          </div>
        )}
        <ul className="meal-list">
          {shown.map((m) => (
>>>>>>> REPLACE
<<<<<<< SEARCH
              </a>
            </li>
=======
              </a>
              {onFavourite !== undefined && (
                <button type="button" className="fav" aria-pressed={m.favourite === true} aria-label={'Favourite: ' + m.name}
                  onClick={() => onFavourite(m.id, m.favourite !== true)}>{m.favourite === true ? '★' : '☆'}</button>
              )}
            </li>
>>>>>>> REPLACE
<<<<<<< SEARCH
        </ul>
      )}
=======
        </ul>
        </>
      )}
>>>>>>> REPLACE
```
