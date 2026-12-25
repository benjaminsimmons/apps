# menu MealRecipe.tsx

**File:** `src/menu/MealRecipe.tsx`
**Tests:** `tests/menu-MealRecipe.test.tsx`
**Depends on:** `src/menu/recipe.ts`, `src/menu/meals.ts`

## Purpose
The recipe on a meal's page: read it, type or paste it in, or have Gemini write it into the box to check before saving
("Menu planner: a recipe for each meal, typed in or written by Gemini"). The ingredients Gemini lists that the meal does not have yet
are offered under the box as a ticked list, and the ticked ones join the meal when the recipe is saved
("Menu planner: Write with Gemini puts the ingredients it lists into the meal's ingredients, not the recipe text").

## Interface
```ts
import type { JSX } from 'react'
import type { RecipeReply } from './recipe.ts'
import type { IngredientInput } from './meals.ts'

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

export function MealRecipe(props: MealRecipeProps): JSX.Element
```

## Rules
- **section**: a `<section className="recipe" aria-labelledby="recipe-title">` starting with `<h2 id="recipe-title">Recipe</h2>`.
- **read**: while not editing, a recipe shows in `<div className="recipe-text">` with `style={{ whiteSpace: 'pre-wrap' }}` so the line breaks show (the stylesheet has no recipe rules),
  followed by `<button type="button">Change recipe</button>`. With no recipe, `<p className="empty">No recipe yet.</p>` and `<button type="button">Add a recipe</button>`.
- **edit**: either button switches to a `<form>` holding `<label htmlFor="recipe-input">Recipe</label>`, `<textarea id="recipe-input" rows={12}>` starting from the recipe (or `''`),
  `<button type="submit">Save recipe</button>` and `<button type="button">Cancel</button>`. Saving calls `onSave` with the text; when it returns true the section goes back to reading,
  otherwise it stays in the form. Cancel goes back to reading without saving, and drops the offered ingredients.
- **write**: when `write` is given and not null, the form also holds `<button type="button" className="secondary">Write with Gemini</button>`, right after the textarea; with no `write`, there is no such button.
  Clicking it calls `write()` once. While it runs the button is disabled and reads `Writing…`. When it gives a reply, its `method` replaces what is in the box and its `ingredients`
  become the offered ingredients, all ticked; nothing is saved until `Save recipe`. When it fails, `<p role="alert">` inside the form shows the error's message; a new click clears it first.
- **offer**: when there are offered ingredients, the form holds, right after the alert's place and before `Save recipe`, a `<fieldset className="add-ingredients">` with
  `<legend>Add these ingredients</legend>` and one `<label>` per ingredient holding `<input type="checkbox">` then the ingredient's name, followed by ` (amount)` when the amount is not `''`.
  Each box can be unticked and ticked again. When `Save recipe` succeeds and `onAddIngredients` is given, it is called once with the ticked ingredients in order, unless none are ticked;
  the offer is then cleared. A refused save keeps the offer.

## Shape
The whole file, exactly:
```tsx
import { useState } from 'react'
import type { FormEvent, JSX } from 'react'
import type { RecipeReply } from './recipe.ts'
import type { IngredientInput } from './meals.ts'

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
```

## Out of scope
The prompt and the check on Gemini's reply (`./recipe.ts`, used by the page), and showing the recipe anywhere but the meal's page.
