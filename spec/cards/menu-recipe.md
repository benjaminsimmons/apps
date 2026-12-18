# menu recipe.ts

**File:** `src/menu/recipe.ts`
**Tests:** `tests/menu-recipe.test.ts`
**Depends on:** `src/menu/types.ts`, `src/menu/prefs.ts`, `src/menu/meals.ts`

## Purpose
Asking Gemini to write a meal's recipe: the prompt, from the meal, its ingredients and the household's food
preferences, and the check on the reply. Part of "Menu planner: a recipe for each meal, typed in or written by
Gemini" and "Menu planner: Write with Gemini puts the ingredients it lists into the meal's ingredients, not the recipe text".
Gemini replies with JSON: the ingredients it uses go to the meal's ingredients, and only the method goes in the recipe box.
The page sends the prompt with `askGemini`; nothing is saved here.

## Interface
```ts
import type { Meal } from './types.ts'
import type { PrefsInput } from './prefs.ts'
import type { IngredientInput } from './meals.ts'

export const RECIPE_NOTHING = 'Gemini did not write a recipe. Try again.'
/** The longest recipe a meal can save (`setRecipe` in `./meals.ts` refuses longer). */
export const RECIPE_MAX = 10000

/** What Gemini wrote: the method for the recipe box, and the ingredients it uses (shop always `''`). */
export interface RecipeReply {
  method: string
  ingredients: IngredientInput[]
}

export function recipePrompt(meal: Meal, prefs: PrefsInput): string
/** The method and ingredients in the reply, or null when it is not readable JSON, has no method, or the method is too long. */
export function parseRecipeReply(reply: string): RecipeReply | null
/** The ingredients in `found` the meal does not have yet, matched by name ignoring case and spaces at the ends; each name once. */
export function missingIngredients(meal: Meal, found: IngredientInput[]): IngredientInput[]
```

## Rules
- **prompt**: `recipePrompt` gives the lines in the Shape joined with `'\n'`: what to reply with (JSON, with its layout and the aisle names from `AISLES`),
  the meal's name, its ingredients (each `name` or `name (amount)` when the amount is not `''`, joined with `', '`), or a line saying none are listed,
  how many it serves and how long it takes when the meal has them, how to write the method, then `prefsLines(prefs)` from `./prefs.ts`.
- **parse**: `parseRecipeReply` drops every line that starts with three backticks (a code fence) and reads the rest as JSON. It gives null when that fails,
  when the result is not an object, or when `method` is not a string or a list of strings. The method is the string, or the list's strings joined with `'\n'`, trimmed;
  null when that is `''` or longer than `RECIPE_MAX`. `ingredients` that is not a list counts as none. Each ingredient that is an object with a `name` string that is
  not empty once trimmed is kept, as `{ name, amount, shop: '', aisle }`: the trimmed name, `amount` trimmed when it is a string or else `''`,
  and `aisle` when it is one of `AISLES` or else `'other'`. Other entries are skipped.
- **missing**: `missingIngredients` keeps, in order, the ingredients whose `name.trim().toLowerCase()` is not the name of one of the meal's ingredients
  (compared the same way) and not already kept.

## Shape
The whole file, exactly:
```ts
import { AISLES, type Aisle, type Meal } from './types.ts'
import { prefsLines, type PrefsInput } from './prefs.ts'
import type { IngredientInput } from './meals.ts'

export const RECIPE_NOTHING = 'Gemini did not write a recipe. Try again.'
/** The longest recipe a meal can save (`setRecipe` in `./meals.ts` refuses longer). */
export const RECIPE_MAX = 10000

/** What Gemini wrote: the method for the recipe box, and the ingredients it uses (shop always `''`). */
export interface RecipeReply {
  method: string
  ingredients: IngredientInput[]
}

export function recipePrompt(meal: Meal, prefs: PrefsInput): string {
  const items = meal.ingredients.map((i) => (i.amount === '' ? i.name : i.name + ' (' + i.amount + ')'))
  const lines = [
    'Write a recipe for a household to cook at home. Reply with only JSON, with no markdown, laid out like this:',
    '{"ingredients": [{"name": "Chicken thighs", "amount": "500 g", "aisle": "meat"}], "method": ["1. Heat the oven to 200 degrees, 10 minutes."]}',
    'Each aisle is one of: ' + AISLES.join(', ') + '.',
    'The meal: ' + meal.name,
    items.length > 0 ? 'Its ingredients: ' + items.join(', ') + '.' : 'No ingredients are listed yet, so choose them.',
  ]
  if (meal.serves !== undefined) lines.push('It serves ' + meal.serves + '.')
  if (meal.minutes !== undefined) lines.push('It should take about ' + meal.minutes + ' minutes.')
  lines.push('List every ingredient the recipe uses, with its amount. Write the method as numbered steps, one per list entry, with timings.')
  return [...lines, ...prefsLines(prefs)].join('\n')
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export function parseRecipeReply(reply: string): RecipeReply | null {
  const text = reply.split('\n').filter((line) => !line.trim().startsWith('```')).join('\n')
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return null
  }
  if (!isObject(value)) return null
  const raw = value.method
  let method: string
  if (typeof raw === 'string') method = raw
  else if (Array.isArray(raw) && raw.every((s) => typeof s === 'string')) method = raw.join('\n')
  else return null
  method = method.trim()
  if (method === '' || method.length > RECIPE_MAX) return null
  const ingredients: IngredientInput[] = []
  const list: unknown[] = Array.isArray(value.ingredients) ? value.ingredients : []
  for (const item of list) {
    if (!isObject(item) || typeof item.name !== 'string' || item.name.trim() === '') continue
    const aisle = AISLES.includes(item.aisle as Aisle) ? (item.aisle as Aisle) : 'other'
    ingredients.push({ name: item.name.trim(), amount: typeof item.amount === 'string' ? item.amount.trim() : '', shop: '', aisle })
  }
  return { method, ingredients }
}

export function missingIngredients(meal: Meal, found: IngredientInput[]): IngredientInput[] {
  const seen = new Set(meal.ingredients.map((i) => i.name.trim().toLowerCase()))
  const out: IngredientInput[] = []
  for (const item of found) {
    const key = item.name.trim().toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}
```

## Out of scope
Sending the prompt (the page does that with `askGemini`), saving the recipe (`setRecipe` in `./meals.ts`), adding the ingredients (`addIngredient` in `./actions.ts`).
