# menu SuggestMeals.tsx

**File:** `src/menu/SuggestMeals.tsx`
**Tests:** `tests/menu-SuggestMeals.test.tsx`
**Depends on:** `src/menu/types.ts`, `src/menu/suggest.ts`

## Purpose
A folded panel on the Meals page: write what you fancy, Gemini suggests up to five meals with their
ingredients, and each one can be added to the meal list with one button after checking it. Part of #266 (Menu
planner: Gemini suggests meals with their ingredients).

## Interface
```ts
import type { JSX } from 'react'
import type { SuggestedMeal } from './suggest.ts'

export interface SuggestMealsProps {
  /** Asks Gemini. Null when there is no Gemini key. Rejects with a message to show. */
  suggest: ((text: string) => Promise<SuggestedMeal[]>) | null
  /** True when the meal was added. */
  onAdd: (meal: SuggestedMeal) => boolean
}

export const SUGGEST_NO_KEY = 'To get meal ideas from Gemini, add your own Gemini key in Settings.'
export const SUGGEST_WRITE_FIRST = 'Write what you would like first.'
export const SUGGEST_CAUTION = 'Gemini can make mistakes. Check each meal and its ingredients before you add it; you can change them afterwards.'

export function SuggestMeals(props: SuggestMealsProps): JSX.Element
```

## Rules
- **panel**: a `<details className="draft-plan">` with `<summary>` reading `Suggest meals with Gemini`, then `<p className="hint">` reading `SUGGEST_CAUTION`, then a `<div className="field">` with `<label htmlFor="suggest-text">` reading `What would you like?` and `<textarea id="suggest-text" rows={3}>`.
- **no-key**: when `suggest` is null, a `<p>` reading `SUGGEST_NO_KEY` comes after the box instead of the button.
- **ask**: otherwise a `<button type="button" className="secondary">` reading `Ask Gemini`, or `Asking…` and disabled while waiting. With an empty trimmed box it asks nothing and shows `SUGGEST_WRITE_FIRST`; otherwise it calls `suggest(text)` and shows the meals. A rejection shows the error's message. Messages are a `<p role="status">` after the button. Asking again replaces the meals shown.
- **results**: the meals show in a `<div className="draft-result">`, each as an `<h2>` with its name, a `<ul className="draft-items">` with one `<li>` per ingredient reading its name, then ` (` + `amount` + `)` when the amount is not empty, then ` · ` + the aisle's label from `AISLE_LABELS`, then ` · ` + the shop when it is not empty; then `<button type="button">` reading `Add ` + the meal's name.
- **add**: pressing it calls `onAdd(meal)`; when that returns true the button is replaced by `<p role="status">` reading `Added to your meals.` for that meal only. When it returns false the button stays (the page shows the app's message).

## Shape
The whole file, exactly:
```tsx
import { useState, type JSX } from 'react'
import { AISLE_LABELS } from './types.ts'
import type { SuggestedMeal } from './suggest.ts'

export interface SuggestMealsProps {
  /** Asks Gemini. Null when there is no Gemini key. Rejects with a message to show. */
  suggest: ((text: string) => Promise<SuggestedMeal[]>) | null
  /** True when the meal was added. */
  onAdd: (meal: SuggestedMeal) => boolean
}

export const SUGGEST_NO_KEY = 'To get meal ideas from Gemini, add your own Gemini key in Settings.'
export const SUGGEST_WRITE_FIRST = 'Write what you would like first.'
export const SUGGEST_CAUTION = 'Gemini can make mistakes. Check each meal and its ingredients before you add it; you can change them afterwards.'

export function SuggestMeals(props: SuggestMealsProps): JSX.Element {
  const [text, setText] = useState('')
  const [asking, setAsking] = useState(false)
  const [status, setStatus] = useState('')
  const [meals, setMeals] = useState<SuggestedMeal[]>([])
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

  const add = (meal: SuggestedMeal) => {
    if (props.onAdd(meal)) setAdded([...added, meal.name])
  }

  return (
    <details className="draft-plan">
      <summary>Suggest meals with Gemini</summary>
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
                  <ul className="draft-items">
                    {meal.ingredients.map((item, i) => (
                      <li key={i}>
                        {item.name + (item.amount !== '' ? ' (' + item.amount + ')' : '') + ' · ' + AISLE_LABELS[item.aisle] + (item.shop !== '' ? ' · ' + item.shop : '')}
                      </li>
                    ))}
                  </ul>
                  {added.includes(meal.name) ? (
                    <p role="status">Added to your meals.</p>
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
```

## Out of scope
Asking Gemini and reading its reply (`suggest.ts` and the app), saving (the actions).
