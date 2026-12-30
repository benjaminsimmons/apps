import { AISLES, type MenuData } from './types.ts'
import { addIngredient, addMeal, setRecipe, type IngredientInput } from './meals.ts'
import { knownShops, liveMeals } from './views.ts'
import { currentPrefs, prefsLines } from './prefs.ts'
import { showMeals } from './active.ts'

export interface SuggestedMeal {
  name: string
  ingredients: IngredientInput[]
  /** How to make it, how many it feeds and its minutes, when a recipe was brought in with them. */
  recipe?: string
  serves?: number
  minutes?: number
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
    'Give at most ' + SUGGEST_MAX_MEALS + ' meals, in this shape: [{"name": a short meal name, "ingredients": [{"name": the ingredient, "amount": how much to buy for the meal, such as "500 g" or "2 tins", "shop": where to buy it, "aisle": one of ' + AISLES.join(', ') + ', "goesOff": true when it goes off within a week of buying, such as fresh meat, fish, milk or bagged salad, else false}]}].',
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
      ingredients.push({ name: itemName, amount: textOf(item.amount, 40), shop, aisle, ...(typeof item.goesOff === 'boolean' ? { checkDate: item.goesOff } : {}) })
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
  if (meal.recipe !== undefined) next = setRecipe(next, mealId, meal.recipe, now)
  const { serves, minutes } = meal
  if (serves === undefined && minutes === undefined) return next
  return { ...next, meals: next.meals.map((m) => (m.id === mealId ? { ...m, ...(serves === undefined ? {} : { serves }), ...(minutes === undefined ? {} : { minutes }) } : m)) }
}

/** Why the meal cannot be added, such as a name already used; `''` when it can. */
export function whyNotAdded(data: MenuData, meal: SuggestedMeal): string {
  try {
    addSuggestedMeal(data, meal, new Date(0), 'try', meal.ingredients.map((_, i) => 'try' + i))
    return ''
  } catch (e) {
    return e instanceof Error ? e.message : String(e)
  }
}
