# menu MealsView.tsx

**File:** `src/menu/MealsView.tsx`
**Tests:** `tests/menu-MealsView.test.tsx`, `tests/menu-MealsView-select.test.tsx`
**Depends on:** `src/menu/types.ts`, `src/menu/suggest.ts`, `src/menu/SuggestMeals.tsx`, `src/menu/active.ts`, `src/menu/MealSelect.tsx`

## Purpose
The list of every meal, each a link to its page with how many ingredients it has, and a box to add a new meal.
The list can show the active meals, the inactive ones or all of them, and "Select meals" turns it into tick boxes
for changing several at once.

## Interface
```ts
import type { JSX } from 'react'
import type { Meal } from './types.ts'
import type { SuggestedMeal } from './suggest.ts'

export interface MealsViewProps {
  /** Already in order (`liveMeals`), active and inactive alike. */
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
  /** Deletes the ticked meals; true when it worked. No "Select meals" button unless this and `onSetActive` are given. */
  onDeleteMeals?: (ids: string[]) => boolean
  /** Makes the ticked meals active (true) or inactive (false); true when it worked. */
  onSetActive?: (ids: string[], active: boolean) => boolean
}

export function MealsView(props: MealsViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Meals` and `<p className="subtitle">` reading `Your meals, each with what it needs. Pick seven of them for the week under Pick meals.`
- **add**: then a `<form className="add-meal">` holding a `<div className="field grow">` with a visible `<label htmlFor="new-meal">` reading `New meal` and `<input id="new-meal" type="text" autoComplete="off">`, then `<button type="submit">` reading `Add meal`. Submitting calls `preventDefault()` and `onAdd(text)`; the box is emptied only when that returns true.
- **suggest**: right after the form, `<SuggestMeals suggest={props.suggest} onAdd={props.onAddSuggested} />`.
- **empty**: with no meals, a `<p className="empty">` reading `No meals yet. Add your first one above.`, and nothing below it.
- **list**: otherwise a `<ul className="meal-list">` with one `<li>` per shown meal, in the order given, holding one link to `'#/menu/meal/' + encodeURIComponent(meal.id)` with `<span className="name">` with the meal's name and `<span className="count">` reading `1 ingredient` or `n ingredients` (`0 ingredients` for none).
- **inactive-mark**: inside the link, right after the name, a meal that is not active (`isActive` from `./active.ts`) has `<span className="hint">Inactive</span>`; an active meal has none.
- **clash**: after the count, inside the link, when `props.clashes` is given and gives any entries for the meal, `<span className="clash">` reading `'Clashes with: ' + list.join(', ')`; nothing otherwise.
- **favourites**: when `onFavourite` is given, each `<li>` ends, after the link, with `<button type="button" className="fav" aria-pressed={favourite} aria-label={'Favourite: ' + name}>` showing `★` for a favourite and `☆` otherwise; pressing it calls `onFavourite(id, !favourite)`. When any meal is a favourite, a `<div className="check">` with a checkbox `only-favourites` labelled `Only favourites` comes before the list; ticked, only the favourites are shown ("Menu planner: favourite meals").
- **show**: when any meal is inactive, the first thing after the suggestions is a `<div className="field">` with a visible `<label htmlFor="meal-show">` reading `Show` and `<select id="meal-show">` with one `<option>` per entry of `MEAL_SHOWS`, its value the entry and its text from `MEAL_SHOW_LABELS` (`Active meals`, `Inactive meals`, `All meals`), starting at `active`. The meals shown are `showMeals(meals, show)` from `./active.ts`, after the favourites filter. With no inactive meal there is no Show box and every meal is shown ("Menu planner: bulk delete and deactivate meals").
- **show-empty**: when there are meals but none is shown, a `<p className="empty">` reading `No meals here. Choose another list under Show.` takes the list's place.
- **select**: when `onDeleteMeals` and `onSetActive` are both given, a `<div className="choices">` holding `<button type="button" className="secondary">` reading `Select meals` comes after the favourites box and before the list. Pressing it hides that button and puts `<MealSelect meals={shown} onDelete={onDeleteMeals} onSetActive={onSetActive} onDone={…} />` in the list's place, with the same shown meals; its Done brings the plain list and the button back. The Show box and the favourites box stay above it and still filter it.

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
    <>
      {hasInactive && (
        <div className="field">
          <label htmlFor="meal-show">Show</label>
          <select id="meal-show" value={show} onChange={(e) => setChosenShow(MEAL_SHOWS.find((s) => s === e.target.value) ?? 'active')}>
            {MEAL_SHOWS.map((s) => <option key={s} value={s}>{MEAL_SHOW_LABELS[s]}</option>)}
          </select>
        </div>
      )}
      {hasFavourites && (
        <div className="check">
          <input id="only-favourites" type="checkbox" checked={onlyFavourites} onChange={(e) => setOnlyFavourites(e.target.checked)} />
          <label htmlFor="only-favourites">Only favourites</label>
        </div>
      )}
      {canSelect && !selecting && (
        <div className="choices">
          <button type="button" className="secondary" onClick={() => setSelecting(true)}>Select meals</button>
        </div>
      )}
      {canSelect && selecting ? (
        <MealSelect meals={shown} onDelete={onDeleteMeals} onSetActive={onSetActive} onDone={() => setSelecting(false)} />
      ) : shown.length === 0 ? (
        <p className="empty">No meals here. Choose another list under Show.</p>
      ) : (
        <ul className="meal-list">
          {shown.map((m) => (
            <li key={m.id}>
              <a href={'#/menu/meal/' + encodeURIComponent(m.id)}>
                <span className="name">{m.name}</span>
                {!isActive(m) && <span className="hint">Inactive</span>}
                <span className="count">{m.ingredients.length === 1 ? '1 ingredient' : m.ingredients.length + ' ingredients'}</span>
                {clashText(m) !== '' && <span className="clash">{clashText(m)}</span>}
              </a>
              {onFavourite !== undefined && (
                <button type="button" className="fav" aria-pressed={m.favourite === true} aria-label={'Favourite: ' + m.name}
                  onClick={() => onFavourite(m.id, m.favourite !== true)}>{m.favourite === true ? '★' : '☆'}</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )}
</section>
```
with, inside the function:
```tsx
const [name, setName] = useState('')
const [onlyFavourites, setOnlyFavourites] = useState(false)
const [chosenShow, setChosenShow] = useState<MealShow>('active')
const [selecting, setSelecting] = useState(false)
const hasFavourites = props.meals.some((m) => m.favourite === true)
const hasInactive = props.meals.some((m) => !isActive(m))
const show: MealShow = hasInactive ? chosenShow : 'active'
const byFavourite = hasFavourites && onlyFavourites ? props.meals.filter((m) => m.favourite === true) : props.meals
const shown = showMeals(byFavourite, show)
const onFavourite = props.onFavourite
const onDeleteMeals = props.onDeleteMeals
const onSetActive = props.onSetActive
const canSelect = onDeleteMeals !== undefined && onSetActive !== undefined
const submit = (event: FormEvent) => { event.preventDefault(); if (props.onAdd(name)) setName('') }
const clashText = (m: Meal): string => { const list = props.clashes === undefined ? [] : props.clashes(m); return list.length === 0 ? '' : 'Clashes with: ' + list.join(', ') }
```
Write the `MealSelect` branch so TypeScript knows both handlers are defined there, for example `canSelect && selecting && onDeleteMeals !== undefined && onSetActive !== undefined ? <MealSelect … /> : …`.
Imports: `import { useState, type FormEvent, type JSX } from 'react'`, `import { SuggestMeals } from './SuggestMeals.tsx'`, `import { MealSelect } from './MealSelect.tsx'`, `import { MEAL_SHOWS, MEAL_SHOW_LABELS, isActive, showMeals, type MealShow } from './active.ts'`, `import type { Meal } from './types.ts'`, `import type { SuggestedMeal } from './suggest.ts'`.

## Out of scope
Opening the new meal (the page does that), sorting, the tick boxes and their buttons (`MealSelect.tsx`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type FormEvent, type JSX } from 'react'
import { SuggestMeals } from './SuggestMeals.tsx'
import { MealSelect } from './MealSelect.tsx'
import { MEAL_SHOWS, MEAL_SHOW_LABELS, isActive, showMeals, type MealShow } from './active.ts'
import type { Meal } from './types.ts'
import type { SuggestedMeal } from './suggest.ts'

export interface MealsViewProps {
  /** Already in order (`liveMeals`), active and inactive alike. */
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
  /** Deletes the ticked meals; true when it worked. No "Select meals" button unless this and `onSetActive` are given. */
  onDeleteMeals?: (ids: string[]) => boolean
  /** Makes the ticked meals active (true) or inactive (false); true when it worked. */
  onSetActive?: (ids: string[], active: boolean) => boolean
}

export function MealsView(props: MealsViewProps): JSX.Element {
  const [name, setName] = useState('')
  const [onlyFavourites, setOnlyFavourites] = useState(false)
  const [chosenShow, setChosenShow] = useState<MealShow>('active')
  const [selecting, setSelecting] = useState(false)
  const hasFavourites = props.meals.some((m) => m.favourite === true)
  const hasInactive = props.meals.some((m) => !isActive(m))
  const show: MealShow = hasInactive ? chosenShow : 'active'
  const byFavourite = hasFavourites && onlyFavourites ? props.meals.filter((m) => m.favourite === true) : props.meals
  const shown = showMeals(byFavourite, show)
  const onFavourite = props.onFavourite
  const onDeleteMeals = props.onDeleteMeals
  const onSetActive = props.onSetActive
  const canSelect = onDeleteMeals !== undefined && onSetActive !== undefined
  const submit = (event: FormEvent) => { event.preventDefault(); if (props.onAdd(name)) setName('') }
  const clashText = (m: Meal): string => { const list = props.clashes === undefined ? [] : props.clashes(m); return list.length === 0 ? '' : 'Clashes with: ' + list.join(', ') }

  return (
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
        <>
          {hasInactive && (
            <div className="field">
              <label htmlFor="meal-show">Show</label>
              <select id="meal-show" value={show} onChange={(e) => setChosenShow(MEAL_SHOWS.find((s) => s === e.target.value) ?? 'active')}>
                {MEAL_SHOWS.map((s) => <option key={s} value={s}>{MEAL_SHOW_LABELS[s]}</option>)}
              </select>
            </div>
          )}
          {hasFavourites && (
            <div className="check">
              <input id="only-favourites" type="checkbox" checked={onlyFavourites} onChange={(e) => setOnlyFavourites(e.target.checked)} />
              <label htmlFor="only-favourites">Only favourites</label>
            </div>
          )}
          {canSelect && !selecting && (
            <div className="choices">
              <button type="button" className="secondary" onClick={() => setSelecting(true)}>Select meals</button>
            </div>
          )}
          {selecting && onDeleteMeals !== undefined && onSetActive !== undefined ? (
            <MealSelect meals={shown} onDelete={onDeleteMeals} onSetActive={onSetActive} onDone={() => setSelecting(false)} />
          ) : shown.length === 0 ? (
            <p className="empty">No meals here. Choose another list under Show.</p>
          ) : (
            <ul className="meal-list">
              {shown.map((m) => (
                <li key={m.id}>
                  <a href={'#/menu/meal/' + encodeURIComponent(m.id)}>
                    <span className="name">{m.name}</span>
                    {!isActive(m) && <span className="hint">Inactive</span>}
                    <span className="count">{m.ingredients.length === 1 ? '1 ingredient' : m.ingredients.length + ' ingredients'}</span>
                    {clashText(m) !== '' && <span className="clash">{clashText(m)}</span>}
                  </a>
                  {onFavourite !== undefined && (
                    <button type="button" className="fav" aria-pressed={m.favourite === true} aria-label={'Favourite: ' + m.name}
                      onClick={() => onFavourite(m.id, m.favourite !== true)}>{m.favourite === true ? '★' : '☆'}</button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
```
