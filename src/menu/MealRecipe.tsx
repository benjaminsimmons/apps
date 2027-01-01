import { useState } from 'react'
import type { FormEvent, JSX } from 'react'
import type { RecipeReply } from './recipe.ts'
import type { IngredientInput } from './ingredients.ts'

export interface MealRecipeProps {
  /** The meal's recipe, or undefined when it has none. */
  recipe: string | undefined
  /** True when the recipe was saved. */
  onSave: (recipe: string) => boolean
  /** Asks Gemini to write the recipe; gives the method and the ingredients the meal does not have yet. Null or not given when there is no Gemini key. */
  write?: (() => Promise<RecipeReply>) | null
  /** Adds the ticked ingredients to the meal, after the recipe is saved. */
  onAddIngredients?: (items: IngredientInput[]) => void
}

export function MealRecipe(props: MealRecipeProps): JSX.Element {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [offered, setOffered] = useState<IngredientInput[]>([])
  const [ticked, setTicked] = useState<boolean[]>([])

  const start = () => {
    setText(props.recipe ?? '')
    setError('')
    setOffered([])
    setTicked([])
    setEditing(true)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!props.onSave(text)) return
    const chosen = offered.filter((_, i) => ticked[i])
    if (props.onAddIngredients !== undefined && chosen.length > 0) props.onAddIngredients(chosen)
    setOffered([])
    setTicked([])
    setEditing(false)
  }

  const handleCancel = () => {
    setOffered([])
    setTicked([])
    setEditing(false)
  }

  const ask = async (write: () => Promise<RecipeReply>) => {
    setError('')
    setBusy(true)
    try {
      const reply = await write()
      setText(reply.method)
      setOffered(reply.ingredients)
      setTicked(reply.ingredients.map(() => true))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
    setBusy(false)
  }

  if (!editing) {
    return (
      <section className="recipe" aria-labelledby="recipe-title">
        <h2 id="recipe-title">Recipe</h2>
        {props.recipe ? (
          <>
            <div className="recipe-text" style={{ whiteSpace: 'pre-wrap' }}>
              {props.recipe}
            </div>
            <button type="button" onClick={start}>Change recipe</button>
          </>
        ) : (
          <>
            <p className="empty">No recipe yet.</p>
            <button type="button" onClick={start}>Add a recipe</button>
          </>
        )}
      </section>
    )
  }

  return (
    <section className="recipe" aria-labelledby="recipe-title">
      <h2 id="recipe-title">Recipe</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="recipe-input">Recipe</label>
        <textarea
          id="recipe-input"
          rows={12}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {props.write != null && (
          <button type="button" className="secondary" disabled={busy} onClick={() => { const w = props.write; if (w != null) void ask(w) }}>
            {busy ? 'Writing…' : 'Write with Gemini'}
          </button>
        )}
        {error !== '' && <p role="alert">{error}</p>}
        {offered.length > 0 && (
          <fieldset className="add-ingredients">
            <legend>Add these ingredients</legend>
            {offered.map((item, i) => (
              <label key={i}>
                <input
                  type="checkbox"
                  checked={ticked[i] ?? false}
                  onChange={() => setTicked((t) => t.map((v, j) => (j === i ? !v : v)))}
                />
                {item.amount === '' ? item.name : item.name + ' (' + item.amount + ')'}
              </label>
            ))}
          </fieldset>
        )}
        <button type="submit">Save recipe</button>
        <button type="button" onClick={handleCancel}>Cancel</button>
      </form>
    </section>
  )
}
