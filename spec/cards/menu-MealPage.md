# menu MealPage.tsx

**File:** `src/menu/MealPage.tsx`
**Tests:** `tests/menu-MealPage.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/gemini.ts`, `src/menu/types.ts`, `src/menu/actions.ts`, `src/menu/prefs.ts`, `src/menu/recipe.ts`, `src/menu/views.ts`, `src/menu/MealEditor.tsx`, `src/menu/MealRecipe.tsx`, `src/menu/MealTools.tsx`

## Purpose
Menu planner's page for one meal: it joins `MealEditor`, the recipe and the meal's options to the data, the actions and Gemini.

## Interface
```ts
export interface MealPageProps {
  data: MenuData
  /** The meal to show, or null when the address names one that is not there. */
  meal: Meal | null
  actions: MenuActions
  geminiKey: string
  fetchFn: FetchLike
  /** Called after the meal is deleted. */
  onDeleted: () => void
}

export function MealPage(props: MealPageProps): JSX.Element
```

## Rules
- **missing**: with `meal` null it shows `Meal not found` as the page title and `This meal no longer exists.`
- **ingredients**: adding, changing and deleting an ingredient call the actions with the meal's id.
- **recipe**: `MealRecipe` is `top`, with `key` `meal.id + '-recipe'`, so its draft starts again for another meal. `write`: with no Gemini key it is null; otherwise it asks Gemini and throws `new Error(RECIPE_NOTHING)` when the answer holds nothing usable. No `try`/`catch`: other errors pass through, and the view shows them. It gives only the ingredients the meal does not have (`missingIngredients`).
- **delete**: `onDeleted` is called only when `actions.deleteMeal` returns true.

## Out of scope
Finding the meal from the address, which is in `MenuApp.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { askGemini } from '../shared/gemini.ts'
import type { Meal, MenuData } from './types.ts'
import type { MenuActions } from './actions.ts'
import { clashes, currentPrefs } from './prefs.ts'
import { RECIPE_NOTHING, missingIngredients, parseRecipeReply, recipePrompt, type RecipeReply } from './recipe.ts'
import { knownShops } from './views.ts'
import { MealEditor } from './MealEditor.tsx'
import { MealRecipe } from './MealRecipe.tsx'
import { MealTools } from './MealTools.tsx'

export interface MealPageProps {
  data: MenuData
  /** The meal to show, or null when the address names one that is not there. */
  meal: Meal | null
  actions: MenuActions
  geminiKey: string
  fetchFn: FetchLike
  /** Called after the meal is deleted. */
  onDeleted: () => void
}

/** One meal: its recipe, its ingredients and its options. */
export function MealPage(props: MealPageProps): JSX.Element {
  const { data, meal, actions, geminiKey } = props
  if (meal === null) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Meal not found</h1>
        <p>This meal no longer exists.</p>
      </section>
    )
  }
  const prefs = currentPrefs(data)
  const write = geminiKey === '' ? null : async (): Promise<RecipeReply> => {
    const answer = await askGemini(props.fetchFn, geminiKey, recipePrompt(meal, prefs))
    const found = parseRecipeReply(answer)
    if (found === null) throw new Error(RECIPE_NOTHING)
    return { method: found.method, ingredients: missingIngredients(meal, found.ingredients) }
  }
  return (
    <MealEditor key={meal.id} meal={meal} shops={knownShops(data)} clashes={clashes(meal, prefs)}
      onAdd={(input) => actions.addIngredient(meal.id, input)}
      onUpdate={(ingredientId, input) => actions.updateIngredient(meal.id, ingredientId, input)}
      onDelete={(ingredientId) => { actions.deleteIngredient(meal.id, ingredientId) }}
      top={<MealRecipe key={meal.id + '-recipe'} recipe={meal.recipe} onSave={(text) => actions.setRecipe(meal.id, text)} write={write}
        onAddIngredients={(items) => { for (const item of items) actions.addIngredient(meal.id, item) }} />}>
      <MealTools key={meal.id} meal={meal} onRename={(name) => actions.renameMeal(meal.id, name)}
        onDelete={() => {
          const ok = actions.deleteMeal(meal.id)
          if (ok) props.onDeleted()
          return ok
        }} />
    </MealEditor>
  )
}
```
