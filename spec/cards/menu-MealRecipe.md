# menu MealRecipe.tsx

**File:** `src/menu/MealRecipe.tsx`
**Tests:** `tests/menu-MealRecipe.test.tsx`
**Depends on:** none

## Purpose
The recipe on a meal's page: read it, type or paste it in, or have Gemini write it into the box to check before saving
("Menu planner: a recipe for each meal, typed in or written by Gemini" and "Change recipe should have button for Gemini to fill recipe").

## Interface
```ts
import type { JSX } from 'react'

export interface MealRecipeProps {
  /** The meal's recipe, or undefined when it has none. */
  recipe: string | undefined
  /** True when the recipe was saved. */
  onSave: (recipe: string) => boolean
  /** Asks Gemini to write the recipe and gives its text; null or not given when there is no Gemini key. */
  write?: (() => Promise<string>) | null
}

export function MealRecipe(props: MealRecipeProps): JSX.Element
```

## Rules
- **section**: a `<section className="recipe" aria-labelledby="recipe-title">` starting with `<h2 id="recipe-title">Recipe</h2>`.
- **read**: while not editing, a recipe shows in `<div className="recipe-text">` with `style={{ whiteSpace: 'pre-wrap' }}` so the line breaks show (the stylesheet has no recipe rules),
  followed by `<button type="button">Change recipe</button>`. With no recipe, `<p className="empty">No recipe yet.</p>` and `<button type="button">Add a recipe</button>`.
- **edit**: either button switches to a `<form>` holding `<label htmlFor="recipe-input">Recipe</label>`, `<textarea id="recipe-input" rows={12}>` starting from the recipe (or `''`),
  `<button type="submit">Save recipe</button>` and `<button type="button">Cancel</button>`. Saving calls `onSave` with the text; when it returns true the section goes back to reading,
  otherwise it stays in the form. Cancel goes back to reading without saving.
- **write**: when `write` is given and not null, the form also holds `<button type="button" className="secondary">Write with Gemini</button>`, right after the textarea; with no `write`, there is no such button.
  Clicking it calls `write()` once. While it runs the button is disabled and reads `Writing…`. When it gives text, that text replaces what is in the box; nothing is saved until `Save recipe`.
  When it fails, `<p role="alert">` inside the form shows the error's message; a new click clears it first.

## Shape
```tsx
const [editing, setEditing] = useState(false)
const [text, setText] = useState('')
const [busy, setBusy] = useState(false)
const [error, setError] = useState('')
const start = () => { setText(props.recipe ?? ''); setError(''); setEditing(true) }
const ask = async (write: () => Promise<string>) => {
  setError('')
  setBusy(true)
  try {
    setText(await write())
  } catch (e) {
    setError(e instanceof Error ? e.message : String(e))
  }
  setBusy(false)
}
```
and, right after the textarea, inside the form:
```tsx
{props.write != null && (
  <button type="button" className="secondary" disabled={busy} onClick={() => { const w = props.write; if (w != null) void ask(w) }}>
    {busy ? 'Writing…' : 'Write with Gemini'}
  </button>
)}
{error !== '' && <p role="alert">{error}</p>}
```

## Out of scope
The prompt and the check on Gemini's reply (`./recipe.ts`, used by the page), and showing the recipe anywhere but the meal's page.
