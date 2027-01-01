import { useState, type JSX } from 'react'
import { AISLE_LABELS } from './types.ts'
import type { IngredientInput } from './ingredients.ts'
import type { SuggestedMeal } from './suggest.ts'

/** What every idea has, whatever else it says. */
interface Idea {
  name: string
  ingredients: IngredientInput[]
}

export interface SuggestMealsProps<T extends Idea = SuggestedMeal> {
  /** Asks Gemini. Null when there is no Gemini key. Rejects with a message to show. */
  suggest: ((text: string) => Promise<T[]>) | null
  /** True when the meal was added. */
  onAdd: (meal: T) => boolean
  /** Suggest meals with Gemini, when not given. */
  title?: string
  /** Said once one is added. */
  added?: string
  /** A line under each one's name. */
  about?: (meal: T) => string
}

export const SUGGEST_NO_KEY = 'To get ideas from Gemini, add your own Gemini key in Settings.'
export const SUGGEST_WRITE_FIRST = 'Write what you would like first.'
export const SUGGEST_CAUTION = 'Gemini can make mistakes. Check each idea and its ingredients before you add it; you can change them afterwards.'

export function SuggestMeals<T extends Idea>(props: SuggestMealsProps<T>): JSX.Element {
  const [text, setText] = useState('')
  const [asking, setAsking] = useState(false)
  const [status, setStatus] = useState('')
  const [meals, setMeals] = useState<T[]>([])
  const [added, setAdded] = useState<string[]>([])

  const ask = async () => {
    if (props.suggest === null) return
    if (text.trim() === '') {
      setStatus(SUGGEST_WRITE_FIRST)
      return
    }
    setAsking(true)
    setStatus('')
    try {
      setMeals(await props.suggest(text))
      setAdded([])
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e))
    } finally {
      setAsking(false)
    }
  }

  const add = (meal: T) => {
    if (props.onAdd(meal)) setAdded([...added, meal.name])
  }

  return (
    <details className="draft-plan">
      <summary>{props.title ?? 'Suggest meals with Gemini'}</summary>
      <p className="hint">{SUGGEST_CAUTION}</p>
      <div className="field">
        <label htmlFor="suggest-text">What would you like?</label>
        <textarea id="suggest-text" rows={3} value={text} onChange={(e) => { setText(e.target.value); setStatus('') }} />
      </div>
      {props.suggest === null ? (
        <p>{SUGGEST_NO_KEY}</p>
      ) : (
        <>
          <button type="button" className="secondary" disabled={asking} onClick={() => { void ask() }}>{asking ? 'Asking…' : 'Ask Gemini'}</button>
          {status !== '' && <p role="status">{status}</p>}
          {meals.length > 0 && (
            <div className="draft-result">
              {meals.map((meal) => (
                <div key={meal.name}>
                  <h2>{meal.name}</h2>
                  {(props.about?.(meal) ?? '') !== '' && <p>{props.about?.(meal)}</p>}
                  <ul className="draft-items">
                    {meal.ingredients.map((item, i) => (
                      <li key={i}>
                        {item.name + (item.amount !== '' ? ' (' + item.amount + ')' : '') + ' · ' + AISLE_LABELS[item.aisle] + (item.shop !== '' ? ' · ' + item.shop : '')}
                      </li>
                    ))}
                  </ul>
                  {added.includes(meal.name) ? (
                    <p role="status">{props.added ?? 'Added to your meals.'}</p>
                  ) : (
                    <button type="button" onClick={() => add(meal)}>{'Add ' + meal.name}</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </details>
  )
}
