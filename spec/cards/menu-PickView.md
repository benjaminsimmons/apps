# menu PickView.tsx

**File:** `src/menu/PickView.tsx`
**Tests:** `tests/menu-PickView.test.tsx`, `tests/menu-PickView-inactive.test.tsx`
**Depends on:** `src/shared/dates.ts`, `src/menu/types.ts`, `src/menu/variety.ts`, `src/menu/active.ts`

## Purpose
Picking the week's seven meals by ticking them, not tied to days yet, and starting a new week when the last one is done.
Only active meals can be picked.

## Interface
```ts
import type { JSX } from 'react'
import type { DateString, Meal } from './types.ts'

export interface PickViewProps {
  /** Every live meal, already in order (`liveMeals`), active and inactive alike. */
  meals: Meal[]
  /** The week's picked meal ids. */
  picked: string[]
  /** The week's first day, or null when there is no week yet. */
  start: DateString | null
  today: DateString
  onToggle: (mealId: string) => void
  /** True when the new week was started. */
  onStartWeek: (start: DateString) => boolean
  /** Fills the empty places with a varied choice; true when meals were picked. */
  onFill: () => boolean
}

export function PickView(props: PickViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Pick meals`, then `<p className="subtitle">` reading `Pick seven meals for the week. They are not tied to days: after shopping, record the best-before dates and the week is put in order.`
- **active-only**: the page works on `showMeals(props.meals, 'active')` from `./active.ts`, never on `props.meals` directly: only active meals are listed, counted and mixed ("Menu planner: bulk delete and deactivate meals").
- **count**: then, when `start` is not null, a `<p>` reading `Week starting ` + `dayLabel(start)` + `.` (for example `Week starting Mon 4 Jan.`); then `<p className="picked-count">` reading `n of 7 picked`, where `n` counts the active meals whose id is in `picked`. Only the week line depends on `start`; the count always shows. Exactly:
  ```tsx
  {props.start !== null && <p>Week starting {dayLabel(props.start)}.</p>}
  <p className="picked-count">{count} of 7 picked</p>
  ```
- **empty**: with no meals at all, after the subtitle, `<p className="empty">` holding `No meals yet. `, then `<a href="#/menu/meals">Add some meals</a>`, then ` first.`
- **all-inactive**: with meals but none of them active, after the subtitle, `<p className="empty">` holding `Every meal is inactive. `, then `<a href="#/menu/meals">Make some active</a>`, then ` on the Meals page first.`, and nothing else below.
- **list**: otherwise `<ul className="pick-list">` with one `<li>` per active meal in the order given, holding `<input type="checkbox" id={'pick-' + meal.id}>`, checked when `picked` holds the id, whose change calls `onToggle(meal.id)`, then `<label htmlFor={'pick-' + meal.id}>` with the meal's name. No box is ever `disabled`: picking an eighth shows the app's message instead.
- **favourite-mark**: a favourite meal's label is its name, a space, then `<span className="fav-mark">Favourite</span>` ("Menu planner: favourite meals").
- **new-week**: last, a `<details className="list-tools">` with `<summary>` reading `Start a new week`, holding a `<form className="list-rename">` with a `<div className="field grow">` holding a visible `<label htmlFor="week-start">` reading `First day` and `<input id="week-start" type="date">` starting at `today`, then `<button type="submit">` reading `Start new week`; then a `<p>` reading `This clears the picked meals and the best-before dates.` Submitting calls `preventDefault()` and `onStartWeek(date)`; when that returns true, a `<p role="status">` reading `New week started.` follows.
- **fill**: after the count, when fewer than 7 are picked, a `<div className="fill-week">` with `<button type="button" aria-describedby="fill-hint">` reading `Pick a varied week`, whose click calls `onFill()`, and `<p id="fill-hint" className="hint">` reading `Fills the empty places with a mix of main proteins and two vegetarian nights, favourites first. The meals already ticked stay.` When `onFill` returned true, a `<p role="status">` reading `Meals picked. Untick any you do not want, and tick others in their place.` follows the div, and stays once the week is full ("Menu planner: pick a varied week from the meal list").
- **mix**: between the count and the fill block, when any meal is picked, `<p className="week-mix">` holding `mixLine` (from `./variety.ts`) of the picked active meals in list order.

## Shape
```tsx
import { useState, type FormEvent, type JSX } from 'react'
import { dayLabel } from '../shared/dates.ts'
import { mixLine } from './variety.ts'
import { showMeals } from './active.ts'
import type { DateString, Meal } from './types.ts'

const [date, setDate] = useState(props.today)
const [started, setStarted] = useState(false)
const [filled, setFilled] = useState(false)
const meals = showMeals(props.meals, 'active')
const chosen = meals.filter((m) => props.picked.includes(m.id))
const count = chosen.length
const mix = mixLine(chosen)
const submit = (event: FormEvent) => { event.preventDefault(); setStarted(props.onStartWeek(date)) }
// before the main return, two early returns, each with the heading and subtitle:
// props.meals.length === 0 → <p className="empty">No meals yet. <a href="#/menu/meals">Add some meals</a> first.</p>
// meals.length === 0 → <p className="empty">Every meal is inactive. <a href="#/menu/meals">Make some active</a> on the Meals page first.</p>
// list row:
// <li key={m.id}>
//   <input type="checkbox" id={'pick-' + m.id} checked={props.picked.includes(m.id)} onChange={() => props.onToggle(m.id)} />
//   <label htmlFor={'pick-' + m.id}>{m.name}{m.favourite === true && <> <span className="fav-mark">Favourite</span></>}</label>
// </li>
```

## Out of scope
Putting the meals on days (the week page does that), making meals active (the Meals page does that).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { mixLine } from './variety.ts'
import type { DateString, Meal } from './types.ts'
=======
import { mixLine } from './variety.ts'
import { showMeals } from './active.ts'
import type { DateString, Meal } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  /** Every live meal, already in order (`liveMeals`). */
=======
  /** Every live meal, already in order (`liveMeals`), active and inactive alike. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  const chosen = props.meals.filter((m) => props.picked.includes(m.id))
=======
  const meals = showMeals(props.meals, 'active')
  const chosen = meals.filter((m) => props.picked.includes(m.id))
>>>>>>> REPLACE
<<<<<<< SEARCH
        <p className="empty">No meals yet. <a href="#/menu/meals">Add some meals</a> first.</p>
      </section>
=======
        <p className="empty">No meals yet. <a href="#/menu/meals">Add some meals</a> first.</p>
      </section>
    )
  }

  if (meals.length === 0) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Pick meals</h1>
        <p className="subtitle">Pick seven meals for the week. They are not tied to days: after shopping, record the best-before dates and the week is put in order.</p>
        <p className="empty">Every meal is inactive. <a href="#/menu/meals">Make some active</a> on the Meals page first.</p>
      </section>
>>>>>>> REPLACE
<<<<<<< SEARCH
        {props.meals.map((m) => (
=======
        {meals.map((m) => (
>>>>>>> REPLACE
```
