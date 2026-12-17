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
