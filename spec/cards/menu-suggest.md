# menu suggest.ts

**File:** `src/menu/suggest.ts`
**Tests:** `tests/menu-suggest.test.ts`, `tests/menu-suggest-inactive.test.ts`
**Depends on:** `src/menu/types.ts`, `src/menu/meals.ts`, `src/menu/views.ts`, `src/menu/prefs.ts`, `src/menu/active.ts`

## Purpose
What the Menu planner asks Gemini when someone wants meal ideas, how the reply becomes meals with their
ingredients (amount, shop and aisle), and how one accepted suggestion is added to the meal list in a single
change. Part of #266 (Menu planner: Gemini suggests meals with their ingredients).

## Interface
```ts
import type { MenuData } from './types.ts'
import type { IngredientInput } from './meals.ts'

export interface SuggestedMeal {
  name: string
  ingredients: IngredientInput[]
}

export const SUGGEST_NOTHING = 'Gemini did not suggest any new meals. Try asking another way.'
export const SUGGEST_MAX_MEALS = 5
export const SUGGEST_MAX_INGREDIENTS = 20

export function suggestPrompt(text: string, data: MenuData): string
/** The new meals in the reply, or null when there are none. */
export function parseSuggestReply(reply: string, data: MenuData): SuggestedMeal[] | null
/** Adds the meal and its ingredients; `ingredientIds` has one id per ingredient, in order. */
export function addSuggestedMeal(data: MenuData, meal: SuggestedMeal, now: Date, mealId: string, ingredientIds: string[]): MenuData
```

## Rules
- **prompt**: `suggestPrompt` gives the lines in the Shape joined with `'\n'`: what to reply with, the JSON shape (with the aisles from `AISLES`), what to leave out, the shops from `knownShops(data)` (or, with none, to leave `shop` as `""`), the names of the active live meals so Gemini suggests different ones (or, with no live meals at all, that there are none yet), then the household's food preferences as `prefsLines(currentPrefs(data))` from `./prefs.ts` (allergies, foods they don't eat, and the recipe level), then `What they asked for:` and the trimmed text.
- **prompt-inactive**: the meals are split with `showMeals(liveMeals(data), 'active')` and `showMeals(liveMeals(data), 'inactive')` from `./active.ts`. Only active meals are named in `They already have these meals, so suggest different ones: …`; that line is left out when there are no active meals. When any meal is inactive, the next line is `They no longer make these, so do not suggest them either: ` + their names joined with `', '` + `.`. `They have no meals saved yet.` is written only when there are no live meals at all ("Menu planner: bulk delete and deactivate meals").
- **parse**: `parseSuggestReply` reads the JSON array between the first `[` and the last `]`; when there is none, or it does not parse, or it is not an array, it gives null.
- **meals**: each entry that is an object with a `name` string, trimmed and cut to 100 characters, not empty, and not the name of a live meal (active or inactive) or of an earlier suggestion (ignoring case), becomes a meal, up to `SUGGEST_MAX_MEALS`. An entry left with no usable ingredient is skipped.
- **ingredients**: each item of its `ingredients` array that is an object with a non-empty trimmed `name` (cut to 100 characters) is kept, up to `SUGGEST_MAX_INGREDIENTS`: `amount` is the trimmed string cut to 40 characters, or `''`; `shop` is the known shop with the same name ignoring case, written as the known shop is, otherwise `''`; `aisle` is the value when it is one of `AISLES`, otherwise `'other'`.
- **nothing**: when no meal is left, `parseSuggestReply` gives null.
- **add**: `addSuggestedMeal` calls `addMeal(data, meal.name, now, mealId)`, then `addIngredient` for each ingredient with its id from `ingredientIds`, in order, so the checks in `meals.ts` apply (a name already taken throws its `MenuError`).

## Shape
The whole file, exactly:
```ts
import { AISLES, type MenuData } from './types.ts'
import { addIngredient, addMeal, type IngredientInput } from './meals.ts'
import { knownShops, liveMeals } from './views.ts'
import { currentPrefs, prefsLines } from './prefs.ts'
import { showMeals } from './active.ts'

export interface SuggestedMeal {
  name: string
  ingredients: IngredientInput[]
}

export const SUGGEST_NOTHING = 'Gemini did not suggest any new meals. Try asking another way.'
export const SUGGEST_MAX_MEALS = 5
export const SUGGEST_MAX_INGREDIENTS = 20

export function suggestPrompt(text: string, data: MenuData): string {
  const shops = knownShops(data)
  const all = liveMeals(data)
  const meals = showMeals(all, 'active').map((m) => m.name)
  const resting = showMeals(all, 'inactive').map((m) => m.name)
  return [
    'Suggest dinners for a household to cook at home. Reply with only a JSON array, no other text.',
    'Give at most ' + SUGGEST_MAX_MEALS + ' meals, in this shape: [{"name": a short meal name, "ingredients": [{"name": the ingredient, "amount": how much to buy for the meal, such as "500 g" or "2 tins", "shop": where to buy it, "aisle": one of ' + AISLES.join(', ') + '}]}].',
    'List what needs buying for the meal, and leave out salt, pepper, oil and water.',
    shops.length > 0 ? 'For "shop", use one of these shops, or "" when any shop will do: ' + shops.join(', ') + '.' : 'Leave "shop" as "".',
    ...(meals.length > 0 ? ['They already have these meals, so suggest different ones: ' + meals.join(', ') + '.'] : []),
    ...(resting.length > 0 ? ['They no longer make these, so do not suggest them either: ' + resting.join(', ') + '.'] : []),
    ...(all.length === 0 ? ['They have no meals saved yet.'] : []),
    ...prefsLines(currentPrefs(data)),
    'What they asked for:',
    text.trim(),
  ].join('\n')
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function textOf(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

/** The new meals in the reply, or null when there are none. */
export function parseSuggestReply(reply: string, data: MenuData): SuggestedMeal[] | null {
  const start = reply.indexOf('[')
  const end = reply.lastIndexOf(']')
  if (start === -1 || end <= start) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(reply.slice(start, end + 1))
  } catch {
    return null
  }
  if (!Array.isArray(parsed)) return null
  const shops = knownShops(data)
  const taken = new Set(liveMeals(data).map((m) => m.name.toLowerCase()))
  const meals: SuggestedMeal[] = []
  for (const entry of parsed as unknown[]) {
    if (meals.length === SUGGEST_MAX_MEALS) break
    if (!isObject(entry)) continue
    const name = textOf(entry.name, 100)
    if (name === '' || taken.has(name.toLowerCase())) continue
    const items: unknown[] = Array.isArray(entry.ingredients) ? (entry.ingredients as unknown[]) : []
    const ingredients: IngredientInput[] = []
    for (const item of items) {
      if (ingredients.length === SUGGEST_MAX_INGREDIENTS) break
      if (!isObject(item)) continue
      const itemName = textOf(item.name, 100)
      if (itemName === '') continue
      const shopName = textOf(item.shop, 100).toLowerCase()
      const shop = shops.find((s) => s.toLowerCase() === shopName) ?? ''
      const aisle = AISLES.find((a) => a === item.aisle) ?? 'other'
      ingredients.push({ name: itemName, amount: textOf(item.amount, 40), shop, aisle })
    }
    if (ingredients.length === 0) continue
    taken.add(name.toLowerCase())
    meals.push({ name, ingredients })
  }
  return meals.length > 0 ? meals : null
}

/** Adds the meal and its ingredients; `ingredientIds` has one id per ingredient, in order. */
export function addSuggestedMeal(data: MenuData, meal: SuggestedMeal, now: Date, mealId: string, ingredientIds: string[]): MenuData {
  let next = addMeal(data, meal.name, now, mealId)
  meal.ingredients.forEach((input, i) => {
    next = addIngredient(next, mealId, input, now, ingredientIds[i])
  })
  return next
}
```

## Out of scope
Asking Gemini (the app does that with `askGemini`) and the panel that shows the suggestions.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { currentPrefs, prefsLines } from './prefs.ts'

=======
import { currentPrefs, prefsLines } from './prefs.ts'
import { showMeals } from './active.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  const meals = liveMeals(data).map((m) => m.name)
=======
  const all = liveMeals(data)
  const meals = showMeals(all, 'active').map((m) => m.name)
  const resting = showMeals(all, 'inactive').map((m) => m.name)
>>>>>>> REPLACE
<<<<<<< SEARCH
    meals.length > 0 ? 'They already have these meals, so suggest different ones: ' + meals.join(', ') + '.' : 'They have no meals saved yet.',
=======
    ...(meals.length > 0 ? ['They already have these meals, so suggest different ones: ' + meals.join(', ') + '.'] : []),
    ...(resting.length > 0 ? ['They no longer make these, so do not suggest them either: ' + resting.join(', ') + '.'] : []),
    ...(all.length === 0 ? ['They have no meals saved yet.'] : []),
>>>>>>> REPLACE
```
