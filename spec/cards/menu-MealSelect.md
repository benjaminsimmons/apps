# menu MealSelect.tsx

**File:** `src/menu/MealSelect.tsx`
**Tests:** `tests/menu-MealSelect.test.tsx`
**Depends on:** `src/menu/types.ts`, `src/menu/active.ts`

## Purpose
The meal list with a tick box on each meal, for changing several at once: tick them, or tick all or none, then make
them inactive, make them active again, or delete them after a confirmation ("Menu planner: bulk delete and deactivate meals").

## Interface
```ts
import type { JSX } from 'react'
import type { Meal } from './types.ts'

export interface MealSelectProps {
  /** The meals on show, already filtered and in order. */
  meals: Meal[]
  /** Deletes the meals with these ids; true when it worked. */
  onDelete: (ids: string[]) => boolean
  /** Makes the meals with these ids active (true) or inactive (false); true when it worked. */
  onSetActive: (ids: string[], active: boolean) => boolean
  /** Leaves ticking, back to the plain meal list. */
  onDone: () => void
}

export function MealSelect(props: MealSelectProps): JSX.Element
```

## Rules
- **controls**: first a `<div className="choices">` with three `<button type="button">`: `Select all` (`className="secondary"`), which ticks every meal in `meals`; `Select none` (`className="secondary"`), which unticks them all; and `Done`, whose click calls `onDone()`.
- **count**: then `<p className="picked-count">` reading `n of m ticked`, where `n` counts the ticked meals among `meals` and `m` is `meals.length`. Example: `2 of 5 ticked`.
- **list**: last, `<ul className="pick-list">` with one `<li>` per meal in the order given, holding `<input type="checkbox" id={'select-' + meal.id}>`, ticked when the meal is ticked, whose change ticks or unticks it, then `<label htmlFor={'select-' + meal.id}>` with the meal's name. For a meal that is not active (`isActive` from `./active.ts`), the label's name is followed by a space and `<span className="hint">Inactive</span>`. No box is ever `disabled`.
- **ticked-shown**: only meals in `meals` count as ticked: a ticked meal that leaves `meals` (deleted, or no longer shown) stops counting, and every action uses the ticked meals in the order of `meals`, not the order they were ticked.
- **actions**: between the count and the list, only when any meal is ticked, a `<div className="choices">` with, in this order: `Make inactive` (`className="secondary"`) when any ticked meal is active; `Make active` (`className="secondary"`) when any ticked meal is inactive; and `Delete` (`className="danger"`), all `<button type="button">`.
- **set-active**: `Make inactive` calls `onSetActive(ids, false)` with the ids of the ticked active meals only; `Make active` calls `onSetActive(ids, true)` with the ids of the ticked inactive meals only. When it returns true, every tick is cleared and a `<p role="status">` reads `1 meal made inactive.` or `n meals made inactive.` (`made active.` for Make active), counting the meals sent. When it returns false, the ticks stay and no status is shown.
- **delete-confirm**: `Delete` never calls `onDelete` itself: it shows, after the actions and while any meal is ticked, a `<div className="confirm">` holding `<p>` reading `Delete 2 meals? They are also taken out of this week.` (for one: `Delete 1 meal? It is also taken out of this week.`), then `<button type="button" className="danger">` reading `Yes, delete 2 meals` (`Yes, delete 1 meal`) and `<button type="button" className="secondary">` reading `Keep them`, which hides the confirmation and keeps the ticks.
- **delete**: `Yes, delete …` calls `onDelete(ids)` with the ticked meals' ids. When it returns true, the ticks are cleared, the confirmation closes, and the status reads `2 meals deleted.` (`1 meal deleted.`). When it returns false, the ticks and the confirmation stay and no status is shown.
- **status-place**: the status `<p role="status">` comes after the confirmation and before the list, and stays until the next action replaces it.

## Shape
```tsx
import { useState, type JSX } from 'react'
import { isActive } from './active.ts'
import type { Meal } from './types.ts'

const mealsLabel = (n: number): string => (n === 1 ? '1 meal' : String(n) + ' meals')

export function MealSelect(props: MealSelectProps): JSX.Element {
  const [tickedIds, setTickedIds] = useState<string[]>([])
  const [confirming, setConfirming] = useState(false)
  const [done, setDone] = useState('')
  const ticked = props.meals.filter((m) => tickedIds.includes(m.id))
  const toDeactivate = ticked.filter((m) => isActive(m))
  const toActivate = ticked.filter((m) => !isActive(m))
  const toggle = (id: string) => setTickedIds(tickedIds.includes(id) ? tickedIds.filter((t) => t !== id) : [...tickedIds, id])
  const finish = (message: string) => { setTickedIds([]); setConfirming(false); setDone(message) }
  const change = (list: Meal[], active: boolean) => {
    if (props.onSetActive(list.map((m) => m.id), active)) finish(mealsLabel(list.length) + (active ? ' made active.' : ' made inactive.'))
  }
  const remove = () => {
    if (props.onDelete(ticked.map((m) => m.id))) finish(mealsLabel(ticked.length) + ' deleted.')
  }
  return (
    <>
      <div className="choices">
        <button type="button" className="secondary" onClick={() => setTickedIds(props.meals.map((m) => m.id))}>Select all</button>
        <button type="button" className="secondary" onClick={() => setTickedIds([])}>Select none</button>
        <button type="button" onClick={() => props.onDone()}>Done</button>
      </div>
      <p className="picked-count">{ticked.length} of {props.meals.length} ticked</p>
      {ticked.length > 0 && (
        <div className="choices">
          {toDeactivate.length > 0 && <button type="button" className="secondary" onClick={() => change(toDeactivate, false)}>Make inactive</button>}
          {toActivate.length > 0 && <button type="button" className="secondary" onClick={() => change(toActivate, true)}>Make active</button>}
          <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete</button>
        </div>
      )}
      {confirming && ticked.length > 0 && (
        <div className="confirm">
          <p>Delete {mealsLabel(ticked.length)}? {ticked.length === 1 ? 'It is' : 'They are'} also taken out of this week.</p>
          <button type="button" className="danger" onClick={remove}>Yes, delete {mealsLabel(ticked.length)}</button>
          <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep them</button>
        </div>
      )}
      {done !== '' && <p role="status">{done}</p>}
      <ul className="pick-list">
        {props.meals.map((m) => (
          <li key={m.id}>
            <input type="checkbox" id={'select-' + m.id} checked={tickedIds.includes(m.id)} onChange={() => toggle(m.id)} />
            <label htmlFor={'select-' + m.id}>{m.name}{!isActive(m) && <> <span className="hint">Inactive</span></>}</label>
          </li>
        ))}
      </ul>
    </>
  )
}
```

## Out of scope
Filtering the meals (`MealsView.tsx` does that), changing the data (the page's actions), links to the meals' pages, the favourite stars.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'
import { isActive } from './active.ts'
import type { Meal } from './types.ts'

export interface MealSelectProps {
  /** The meals on show, already filtered and in order. */
  meals: Meal[]
  /** Deletes the meals with these ids; true when it worked. */
  onDelete: (ids: string[]) => boolean
  /** Makes the meals with these ids active (true) or inactive (false); true when it worked. */
  onSetActive: (ids: string[], active: boolean) => boolean
  /** Leaves ticking, back to the plain meal list. */
  onDone: () => void
}

const mealsLabel = (n: number): string => (n === 1 ? '1 meal' : String(n) + ' meals')

/** The meal list with a tick box on each meal, to make several inactive, active or deleted at once. */
export function MealSelect(props: MealSelectProps): JSX.Element {
  const [tickedIds, setTickedIds] = useState<string[]>([])
  const [confirming, setConfirming] = useState(false)
  const [done, setDone] = useState('')
  const ticked = props.meals.filter((m) => tickedIds.includes(m.id))
  const toDeactivate = ticked.filter((m) => isActive(m))
  const toActivate = ticked.filter((m) => !isActive(m))
  const toggle = (id: string) => setTickedIds(tickedIds.includes(id) ? tickedIds.filter((t) => t !== id) : [...tickedIds, id])
  const finish = (message: string) => { setTickedIds([]); setConfirming(false); setDone(message) }
  const change = (list: Meal[], active: boolean) => {
    if (props.onSetActive(list.map((m) => m.id), active)) finish(mealsLabel(list.length) + (active ? ' made active.' : ' made inactive.'))
  }
  const remove = () => {
    if (props.onDelete(ticked.map((m) => m.id))) finish(mealsLabel(ticked.length) + ' deleted.')
  }
  return (
    <>
      <div className="choices">
        <button type="button" className="secondary" onClick={() => setTickedIds(props.meals.map((m) => m.id))}>Select all</button>
        <button type="button" className="secondary" onClick={() => setTickedIds([])}>Select none</button>
        <button type="button" onClick={() => props.onDone()}>Done</button>
      </div>
      <p className="picked-count">{ticked.length} of {props.meals.length} ticked</p>
      {ticked.length > 0 && (
        <div className="choices">
          {toDeactivate.length > 0 && <button type="button" className="secondary" onClick={() => change(toDeactivate, false)}>Make inactive</button>}
          {toActivate.length > 0 && <button type="button" className="secondary" onClick={() => change(toActivate, true)}>Make active</button>}
          <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete</button>
        </div>
      )}
      {confirming && ticked.length > 0 && (
        <div className="confirm">
          <p>Delete {mealsLabel(ticked.length)}? {ticked.length === 1 ? 'It is' : 'They are'} also taken out of this week.</p>
          <button type="button" className="danger" onClick={remove}>Yes, delete {mealsLabel(ticked.length)}</button>
          <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep them</button>
        </div>
      )}
      {done !== '' && <p role="status">{done}</p>}
      <ul className="pick-list">
        {props.meals.map((m) => (
          <li key={m.id}>
            <input type="checkbox" id={'select-' + m.id} checked={tickedIds.includes(m.id)} onChange={() => toggle(m.id)} />
            <label htmlFor={'select-' + m.id}>{m.name}{!isActive(m) && <> <span className="hint">Inactive</span></>}</label>
          </li>
        ))}
      </ul>
    </>
  )
}
```
