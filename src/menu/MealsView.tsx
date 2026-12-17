import { useState, type FormEvent, type JSX } from 'react'
import { SuggestMeals } from './SuggestMeals.tsx'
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

export function MealsView(props: MealsViewProps): JSX.Element {
  const [name, setName] = useState('')
  
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (props.onAdd(name)) {
      setName('')
    }
  }

  const clashText = (m: Meal): string => {
    const list = props.clashes === undefined ? [] : props.clashes(m)
    return list.length === 0 ? '' : 'Clashes with: ' + list.join(', ')
  }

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
      {props.meals.length === 0 ? (
        <p className="empty">No meals yet. Add your first one above.</p>
      ) : (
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
  )
}
