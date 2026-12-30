import { useState, type JSX } from 'react'
import { likelyAisle } from './aisleWords.ts'
import { readIngredient } from './ingredientLine.ts'
import type { IngredientInput } from './ingredients.ts'
import { readRecipe } from './recipeText.ts'
import type { SuggestedMeal } from './suggest.ts'
import { AISLE_LABELS } from './types.ts'

export interface RecipeImportProps {
  /** An ingredient of that name already in a meal, whose shop and aisle are used again; undefined when there is none. */
  known: (name: string) => IngredientInput | undefined
  /** Why the meal cannot be added, or `''` when it can. */
  problem: (meal: SuggestedMeal) => string
  /** True when the meal was added. */
  onAdd: (meal: SuggestedMeal) => boolean
}

interface Draft {
  name: string
  serves: string
  minutes: number | null
  ingredients: string
  method: string
}

/** Turns a recipe copied from a web page into a meal, with its parts to check first. */
export function RecipeImport({ known, problem, onAdd }: RecipeImportProps): JSX.Element {
  const [text, setText] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [said, setSaid] = useState('')
  const [refused, setRefused] = useState('')

  const read = () => {
    if (text.trim() === '') { setSaid('Paste the recipe first.'); return }
    const found = readRecipe(text)
    setRefused('')
    setDraft({ name: found.name, serves: found.serves === null ? '' : String(found.serves), minutes: found.minutes, ingredients: found.ingredients.join('\n'), method: found.method })
    setSaid(found.ingredients.length === 0 ? 'No ingredients were found. Type them in below, one on each line.' : '')
  }
  const items = (draft?.ingredients ?? '').split('\n').filter((l) => l.trim() !== '').map((l): IngredientInput => {
    const line = readIngredient(l)
    // A line that is only an amount, such as "10 cloves", is kept whole.
    const i = line.name === '' ? { name: l.trim(), amount: '' } : line
    const before = known(i.name)
    return { ...i, shop: before?.shop ?? '', aisle: before?.aisle ?? likelyAisle(i.name), ...(before?.checkDate === undefined ? {} : { checkDate: before.checkDate }) }
  })
  const add = () => {
    if (draft === null) return
    const serves = Number(draft.serves)
    const meal: SuggestedMeal = { name: draft.name.trim(), ingredients: items, recipe: draft.method }
    if (Number.isInteger(serves) && serves > 0) meal.serves = serves
    if (draft.minutes !== null) meal.minutes = draft.minutes
    const why = problem(meal)
    setRefused(why)
    if (why !== '' || !onAdd(meal)) return
    setSaid('Added ' + meal.name + ' to your meals.')
    setText('')
    setDraft(null)
  }
  return (
    <details className="draft-plan">
      <summary>Bring in a recipe from a web page</summary>
      <p className="hint">Copy the recipe from the web page, or the whole page, and paste it here. You can check it before it is added. Nothing is sent anywhere.</p>
      <div className="field">
        <label htmlFor="recipe-paste">The recipe</label>
        <textarea id="recipe-paste" rows={5} value={text} onChange={(e) => { setText(e.target.value); setSaid('') }} />
      </div>
      <button type="button" className="secondary" onClick={read}>Read the recipe</button>
      {said !== '' && <p role="status">{said}</p>}
      {draft !== null && (
        <div className="draft-result">
          <div className="field">
            <label htmlFor="recipe-name">Meal name</label>
            <input id="recipe-name" type="text" autoComplete="off" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="recipe-serves">How many people it feeds</label>
            <input id="recipe-serves" type="number" min={1} step={1} value={draft.serves} onChange={(e) => setDraft({ ...draft, serves: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="recipe-ingredients">Ingredients, one on each line</label>
            <textarea id="recipe-ingredients" rows={8} value={draft.ingredients} onChange={(e) => setDraft({ ...draft, ingredients: e.target.value })} />
          </div>
          <p className="hint" id="recipe-buys">These go in the meal and on the shopping list:</p>
          <ul className="draft-items" aria-labelledby="recipe-buys">
            {items.map((i, at) => <li key={at}>{i.name + (i.amount === '' ? '' : ' (' + i.amount + ')') + ' · ' + AISLE_LABELS[i.aisle] + (i.shop === '' ? '' : ' · ' + i.shop)}</li>)}
          </ul>
          <div className="field">
            <label htmlFor="recipe-method">How to make it</label>
            <textarea id="recipe-method" rows={8} value={draft.method} onChange={(e) => setDraft({ ...draft, method: e.target.value })} />
          </div>
          {refused !== '' && <p role="alert" className="message">{refused}</p>}
          <button type="button" onClick={add}>Add this meal</button>
        </div>
      )}
    </details>
  )
}
