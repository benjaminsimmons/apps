import { AISLES, type Aisle, type Meal } from './types.ts'
import { prefsLines, type PrefsInput } from './prefs.ts'
import type { IngredientInput } from './ingredients.ts'

export const RECIPE_NOTHING = 'Gemini did not write a recipe. Try again.'
/** The longest recipe a meal can save (`setRecipe` in `./meals.ts` refuses longer). */
export const RECIPE_MAX = 10000

/** What Gemini wrote: the method for the recipe box, and the ingredients it uses (shop always `''`). */
export interface RecipeReply {
  method: string
  ingredients: IngredientInput[]
}

/** The meal's ingredients for a prompt, each with its amount as typed. */
export function ingredientsText(meal: Pick<Meal, 'ingredients'>): string {
  return meal.ingredients.map((i) => (i.amount === '' ? i.name : i.name + ' (' + i.amount + ')')).join(', ')
}

/** `more` is said after the dish's own facts, such as that it is made to freeze. */
export function recipePrompt(meal: Pick<Meal, 'name' | 'ingredients' | 'serves' | 'minutes'>, prefs: PrefsInput, more: string[] = []): string {
  const lines = [
    'Write a recipe for a household to cook at home. Reply with only JSON, with no markdown, laid out like this:',
    '{"ingredients": [{"name": "Chicken thighs", "amount": "500 g", "aisle": "meat"}], "method": ["1. Heat the oven to 200 degrees, 10 minutes."]}',
    'Each aisle is one of: ' + AISLES.join(', ') + '.',
    'The meal: ' + meal.name,
    meal.ingredients.length > 0 ? 'Its ingredients: ' + ingredientsText(meal) + '.' : 'No ingredients are listed yet, so choose them.',
  ]
  if (meal.serves !== undefined) lines.push('It serves ' + meal.serves + '.')
  if (meal.minutes !== undefined) lines.push('It should take about ' + meal.minutes + ' minutes.')
  lines.push('List every ingredient the recipe uses, with its amount. Write the method as numbered steps, one per list entry, with timings.')
  return [...lines, ...more, ...prefsLines(prefs)].join('\n')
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

export function missingIngredients(meal: Pick<Meal, 'ingredients'>, found: IngredientInput[]): IngredientInput[] {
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
