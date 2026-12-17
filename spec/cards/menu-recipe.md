# menu recipe.ts

**File:** `src/menu/recipe.ts`
**Tests:** `tests/menu-recipe.test.ts`
**Depends on:** `src/menu/types.ts`, `src/menu/prefs.ts`

## Purpose
Asking Gemini to write a meal's recipe: the prompt, from the meal, its ingredients and the household's food
preferences, and the check on the reply. Part of "Menu planner: a recipe for each meal, typed in or written by
Gemini" and "Change recipe should have button for Gemini to fill recipe". The page sends the prompt with
`askGemini` and puts the checked reply in the recipe box; nothing is saved here.

## Interface
```ts
import type { Meal } from './types.ts'
import type { PrefsInput } from './prefs.ts'

export const RECIPE_NOTHING = 'Gemini did not write a recipe. Try again.'
/** The longest recipe a meal can save (`setRecipe` in `./meals.ts` refuses longer). */
export const RECIPE_MAX = 10000

export function recipePrompt(meal: Meal, prefs: PrefsInput): string
/** The recipe in the reply, or null when there is none or it is too long. */
export function parseRecipeReply(reply: string): string | null
```

## Rules
- **prompt**: `recipePrompt` gives the lines in the Shape joined with `'\n'`: what to reply with, the meal's name,
  its ingredients (each `name` or `name (amount)` when the amount is not `''`, joined with `', '`), or a line saying none are listed,
  how many it serves and how long it takes when the meal has them, how to lay the recipe out, then `prefsLines(prefs)` from `./prefs.ts`.
- **parse**: `parseRecipeReply` drops every line that starts with three backticks (a code fence), trims the rest,
  and gives null when that leaves nothing or more than `RECIPE_MAX` characters; otherwise the trimmed text.

## Shape
The whole file, exactly:
```ts
import type { Meal } from './types.ts'
import { prefsLines, type PrefsInput } from './prefs.ts'

export const RECIPE_NOTHING = 'Gemini did not write a recipe. Try again.'
/** The longest recipe a meal can save (`setRecipe` in `./meals.ts` refuses longer). */
export const RECIPE_MAX = 10000

export function recipePrompt(meal: Meal, prefs: PrefsInput): string {
  const items = meal.ingredients.map((i) => (i.amount === '' ? i.name : i.name + ' (' + i.amount + ')'))
  const lines = [
    'Write a recipe for a household to cook at home. Reply with only the recipe as plain text, with no title and no markdown.',
    'The meal: ' + meal.name,
    items.length > 0 ? 'Its ingredients: ' + items.join(', ') + '.' : 'No ingredients are listed yet, so choose them.',
  ]
  if (meal.serves !== undefined) lines.push('It serves ' + meal.serves + '.')
  if (meal.minutes !== undefined) lines.push('It should take about ' + meal.minutes + ' minutes.')
  lines.push('List the ingredients with their amounts first, one per line, then the method as numbered steps, one per line, with timings.')
  return [...lines, ...prefsLines(prefs)].join('\n')
}

export function parseRecipeReply(reply: string): string | null {
  const text = reply.split('\n').filter((line) => !line.trim().startsWith('```')).join('\n').trim()
  if (text === '' || text.length > RECIPE_MAX) return null
  return text
}
```

## Out of scope
Sending the prompt (the page does that with `askGemini`), saving the recipe (`setRecipe` in `./meals.ts`).
