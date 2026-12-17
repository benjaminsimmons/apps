# menu MealEditor.tsx

**File:** `src/menu/MealEditor.tsx`
**Tests:** `tests/menu-MealEditor.test.tsx`
**Depends on:** `src/menu/types.ts`, `src/menu/meals.ts`, `src/menu/views.ts`, `src/menu/IngredientForm.tsx`

## Purpose
A meal's page: its ingredients, each with its amount, shop and aisle, a way to change or remove each one, and a
form to add more. The recipe comes first, above the ingredients, passed in as `top` ("Make recipes display at top of meal").
A warning shows when the meal clashes with the household's food preferences. The meal options (rename, delete) come after, as children.

## Interface
```ts
import type { JSX, ReactNode } from 'react'
import type { IngredientInput } from './meals.ts'
import type { Meal } from './types.ts'

export interface MealEditorProps {
  meal: Meal
  /** Shop names already used, for the Shop box's suggestions. */
  shops: string[]
  /** True when the ingredient was added. */
  onAdd: (input: IngredientInput) => boolean
  /** True when the ingredient was saved. */
  onUpdate: (ingredientId: string, input: IngredientInput) => boolean
  onDelete: (ingredientId: string) => void
  /** Shown above the ingredients: the page passes the recipe here. */
  top?: ReactNode
  /** The food preferences this meal clashes with, from `clashes` in `./prefs.ts`; none when not given. */
  clashes?: string[]
  children?: ReactNode
}

export function MealEditor(props: MealEditorProps): JSX.Element
```

## Rules
- **section**: a `<section className="meal" aria-labelledby="view-title">` starting with `<h1 id="view-title">` with the meal's name, then `<p className="subtitle">` holding `<a href="#/menu/meals">All meals</a>`.
- **clash**: right after the subtitle, when `clashes` has any entries, `<p className="clash" role="note">` reading `'Clashes with your food preferences: ' + clashes.join(', ') + '.'`; nothing when it is missing or empty.
- **top**: then `top`, before the ingredients.
- **list**: then `<h2>` reading `Ingredients`, then either `<p className="empty">` reading `No ingredients yet. Add what this meal needs below.`, or `<ul className="ingredients">` with one `<li>` per ingredient, in order, holding `<span className="name">` with its name, `<span className="facts">` with `ingredientFacts(ingredient)` from `./views.ts`, a `type="button"` button `Change` with `className="secondary"` and `aria-label={'Change ' + name}`, and a `type="button"` button `Delete` with `className="secondary"` and `aria-label={'Delete ' + name}` that calls `onDelete(ingredient.id)`.
- **change**: `Change` turns that one row into `<IngredientForm idPrefix="edit-ingredient" start={the ingredient's name, amount, shop and aisle} shops={shops} submitLabel="Save ingredient" resetOnSave={false} … />` followed by a `type="button"` button `Cancel` with `className="secondary"`. Saving calls `onUpdate(ingredient.id, input)` and, when that returns true, the row goes back to plain text; `Cancel` goes back without saving. Only one row changes at a time.
- **add**: then `<h2>` reading `Add an ingredient` and `<IngredientForm idPrefix="new-ingredient" start={blankIngredient()} shops={shops} submitLabel="Add ingredient" resetOnSave onSave={props.onAdd} />`.
- **children**: `children` come last, inside the `<section>`.

## Shape
```tsx
import { useState, type JSX, type ReactNode } from 'react'
import type { Ingredient, Meal } from './types.ts'
import { blankIngredient, type IngredientInput } from './meals.ts'
import { ingredientFacts } from './views.ts'
import { IngredientForm } from './IngredientForm.tsx'

const [editing, setEditing] = useState<string | null>(null)
const row = (i: Ingredient) => editing === i.id ? (
  <li key={i.id}>
    <IngredientForm idPrefix="edit-ingredient" start={{ name: i.name, amount: i.amount, shop: i.shop, aisle: i.aisle }} shops={props.shops}
      submitLabel="Save ingredient" resetOnSave={false}
      onSave={(input) => { const ok = props.onUpdate(i.id, input); if (ok) setEditing(null); return ok }} />
    <button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button>
  </li>
) : (
  <li key={i.id}>
    <span className="name">{i.name}</span>
    <span className="facts">{ingredientFacts(i)}</span>
    <button type="button" className="secondary" aria-label={'Change ' + i.name} onClick={() => setEditing(i.id)}>Change</button>
    <button type="button" className="secondary" aria-label={'Delete ' + i.name} onClick={() => props.onDelete(i.id)}>Delete</button>
  </li>
)
```
and the top of the section is written exactly:
```tsx
<h1 id="view-title">{props.meal.name}</h1>
<p className="subtitle"><a href="#/menu/meals">All meals</a></p>
{props.clashes !== undefined && props.clashes.length > 0 && (
  <p className="clash" role="note">{'Clashes with your food preferences: ' + props.clashes.join(', ') + '.'}</p>
)}
{props.top}
<h2>Ingredients</h2>
```
The file exports only `MealEditor` and its props type; `ingredientFacts` is imported, never written here.

## Out of scope
Renaming or deleting the meal (the page passes `MealTools` in as children), reordering ingredients.
