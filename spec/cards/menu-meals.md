# menu meals.ts

**File:** `src/menu/meals.ts`
**Tests:** `tests/menu-meals.test.ts`
**Depends on:** `src/shared/records.ts`, `src/menu/types.ts`

## Purpose
Making, renaming and deleting meals, and changing a meal's ingredients. Every function takes the data and returns
new data; it never changes what it was given. A mistake throws a `MenuError` whose message is shown to the user.

## Interface
```ts
import type { Aisle, MenuData } from './types.ts'

/** What the ingredient form gives. */
export interface IngredientInput {
  name: string
  amount: string
  shop: string
  aisle: Aisle
}

export const MEAL_NAME_BLANK = 'Give the meal a name.'
export const MEAL_NAME_LONG = 'Keep the meal name under 100 characters.'
export const MEAL_NAME_TAKEN = 'There is already a meal with that name.'
export const NO_MEAL = 'That meal no longer exists.'
export const INGREDIENT_BLANK = 'Write what the ingredient is.'
export const NO_INGREDIENT = 'That ingredient is no longer in the meal.'
export const RECIPE_LONG = 'Keep the recipe under 10,000 characters.'

export function blankIngredient(): IngredientInput
export function addMeal(data: MenuData, name: string, now: Date, id: string): MenuData
export function renameMeal(data: MenuData, id: string, name: string, now: Date): MenuData
export function deleteMeal(data: MenuData, id: string, now: Date): MenuData
export function setFavourite(data: MenuData, id: string, on: boolean, now: Date): MenuData
export function setRecipe(data: MenuData, id: string, recipe: string, now: Date): MenuData
export function addIngredient(data: MenuData, mealId: string, input: IngredientInput, now: Date, id: string): MenuData
export function updateIngredient(data: MenuData, mealId: string, ingredientId: string, input: IngredientInput, now: Date): MenuData
export function deleteIngredient(data: MenuData, mealId: string, ingredientId: string, now: Date): MenuData
```

## Rules
- **imports**: the file imports only from `../shared/records.ts` and `./types.ts`. It has exactly these two value import lines, with `MenuError` a value import (it is thrown with `new`), plus one `import type { … } from './types.ts'` line naming only the types the file uses (from `Aisle`, `Ingredient`, `Meal`, `MenuData`):
  ```ts
  import { touch } from '../shared/records.ts'
  import { MenuError, WEEK_ID } from './types.ts'
  ```
- **blank**: `blankIngredient()` gives `{ name: '', amount: '', shop: '', aisle: 'veg' }`, a new object each call.
- **check-name**: `addMeal` and `renameMeal` check, in this order: the name is trimmed and must not be blank (`MEAL_NAME_BLANK`); it must be at most 100 characters (`MEAL_NAME_LONG`); no other live meal may have the same name, compared in lower case (`MEAL_NAME_TAKEN`; for `renameMeal`, the meal itself does not count, so renaming `Tacos` to `TACOS` works). Each failure throws `new MenuError(<message>)`.
- **add-meal**: `addMeal` appends `{ id, name: trimmed name, ingredients: [], updatedAt: now.toISOString() }` to `meals`.
- **by-id**: every change finds its meal by id in the full list (`data.meals.map((m) => m.id === id ? … : m)`), never by its position in a filtered list. A meal with `deleted: true` counts as missing: `renameMeal`, `deleteMeal`, `addIngredient`, `updateIngredient` and `deleteIngredient` throw `MenuError(NO_MEAL)` for a meal id that is unknown or deleted, checked before anything else.
- **rename**: `renameMeal` sets the trimmed name and touches the meal with `touch(meal, now)`.
- **delete-meal**: `deleteMeal` marks the meal `deleted: true` and touches it. When the live week (id `WEEK_ID`, not deleted) has the meal's id in `mealIds`, the id is taken out and the week is touched too; otherwise the weeks are left as they are.
- **tidy**: `addIngredient` and `updateIngredient` save a trimmed copy of the input (`name`, `amount` and `shop` each `.trim()`ed); a blank name throws `MenuError(INGREDIENT_BLANK)`, checked after the meal is found.
- **add-ingredient**: `addIngredient` appends `{ id, name, amount, shop, aisle }` (the trimmed input) to the meal's `ingredients` and touches the meal.
- **update-ingredient**: `updateIngredient` replaces the name, amount, shop and aisle of the ingredient with that id, keeping its id and its place in the list, and touches the meal. An ingredient id not in the meal throws `MenuError(NO_INGREDIENT)`, checked before the name.
- **delete-ingredient**: `deleteIngredient` removes the ingredient with that id from the meal's list and touches the meal. An ingredient id not in the meal throws `MenuError(NO_INGREDIENT)`.

- **recipe**: `setRecipe` saves a meal's recipe (#275 (Menu planner: a recipe for each meal, typed in or written by Gemini)). A missing or deleted meal throws `MenuError(NO_MEAL)`. The text is trimmed of spaces and blank lines at both ends;
- **favourite**: `setFavourite(data, id, on, now)` sets `favourite: true` on the meal when `on`, or leaves the field out when not, and stamps `updatedAt`; when the meal already is as asked the same data is given back. A missing or deleted meal throws `NO_MEAL` ("Menu planner: favourite meals").
  over 10,000 characters throws `MenuError(RECIPE_LONG)`. Blank text removes the `recipe` key from the meal (never `recipe: ''`); otherwise the meal gets `recipe` set to it.
  Either way the meal's `updatedAt` becomes `now.toISOString()`, and no other meal changes. Line breaks inside the recipe are kept.

## Out of scope
The week (`week.ts`), sorting and display (`views.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
    ingredients: meal.ingredients.filter((_, idx) => idx !== ingredientIndex)
  }, now)
  
  return {
    ...data,
    meals: data.meals.map(m => m.id === mealId ? updatedMeal : m)
  }
}
=======
    ingredients: meal.ingredients.filter((_, idx) => idx !== ingredientIndex)
  }, now)
  
  return {
    ...data,
    meals: data.meals.map(m => m.id === mealId ? updatedMeal : m)
  }
}

/** Marks a meal as a favourite, or not. The data is given back unchanged when it already is as asked. */
export function setFavourite(data: MenuData, id: string, on: boolean, now: Date): MenuData {
  const meal = data.meals.find((m) => m.id === id)
  if (!meal || meal.deleted) throw new MenuError(NO_MEAL)
  if ((meal.favourite === true) === on) return data
  const updated: Meal = { ...meal, updatedAt: now.toISOString() }
  if (on) updated.favourite = true
  else delete updated.favourite
  return { ...data, meals: data.meals.map((m) => (m.id === id ? updated : m)) }
}
>>>>>>> REPLACE
```
