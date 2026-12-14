# menu MealRecipe.tsx

**File:** `src/menu/MealRecipe.tsx`
**Tests:** `tests/menu-MealRecipe.test.tsx`
**Depends on:** none

## Purpose
The recipe on a meal's page: read it, and type or paste it in (#275 (Menu planner: a recipe for each meal, typed in or written by Gemini)).

## Interface
```ts
import type { JSX } from 'react'

export interface MealRecipeProps {
  /** The meal's recipe, or undefined when it has none. */
  recipe: string | undefined
  /** True when the recipe was saved. */
  onSave: (recipe: string) => boolean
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

## Shape
```tsx
const [editing, setEditing] = useState(false)
const [text, setText] = useState('')
const start = () => { setText(props.recipe ?? ''); setEditing(true) }
```

## Out of scope
Gemini writing the recipe, and showing it anywhere but the meal's page.
