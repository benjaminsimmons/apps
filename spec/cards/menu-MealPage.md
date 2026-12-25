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
- **shops**: the meal's Shop boxes are given `shopNames(data)` from `./shops.ts`, the household's list in its order ("Menu planner: shop drop-down that suggests as you type, with an editable shop list").

## Out of scope
Finding the meal from the address, which is in `MenuApp.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { knownShops } from './views.ts'
=======
import { shopNames } from './shops.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
    <MealEditor key={meal.id} meal={meal} shops={knownShops(data)} clashes={clashes(meal, prefs)}
=======
    <MealEditor key={meal.id} meal={meal} shops={shopNames(data)} clashes={clashes(meal, prefs)}
>>>>>>> REPLACE
```
