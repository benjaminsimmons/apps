import { AISLES, SEASONS, SLOTS, type MenuData, type Season, type Slot } from './types.ts'
import { seasonsIn, setSeasons } from './season.ts'
import { SLOT_PLURALS, plannedSlots, setGoodFor, slotsIn } from './slots.ts'
import { andList } from './words.ts'
import { addIngredient, addMeal, setRecipe } from './meals.ts'
import type { IngredientInput } from './ingredients.ts'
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
  /** The seasons it suits, when Gemini gave them; left out for all year. */
  seasons?: Season[]
  /** The meals of the day it suits, when Gemini gave them; left out for dinner. */
  slots?: Slot[]
}

export const SUGGEST_NOTHING = 'Gemini did not suggest any new meals. Try asking another way.'
export const SUGGEST_MAX_MEALS = 5
export const SUGGEST_MAX_INGREDIENTS = 20

/** One ingredient, as every prompt that asks for ideas describes it. */
export const INGREDIENT_SHAPE = '{"name": the ingredient, "amount": how much to buy for it, such as "500 g" or "2 tins", "shop": where to buy it, "aisle": one of ' + AISLES.join(', ') + ', "goesOff": true when it goes off within a week of buying, such as fresh meat, fish, milk or bagged salad, else false}'

export function shopLine(shops: string[]): string {
  return shops.length > 0 ? 'For "shop", use one of these shops, or "" when any shop will do: ' + shops.join(', ') + '.' : 'Leave "shop" as "".'
}

export function suggestPrompt(text: string, season: Season, data: MenuData): string {
  const shops = knownShops(data)
  const all = liveMeals(data)
  const meals = showMeals(all, 'active').map((m) => m.name)
  const resting = showMeals(all, 'inactive').map((m) => m.name)
  const slots = plannedSlots(data)
  const kinds = andList(slots.map((s) => SLOT_PLURALS[s]))
  // With dinners alone there is nothing to ask: every new meal is one.
  const asked = slots.join() === 'dinner' ? '' : ', "goodFor": which of ' + SLOTS.join(', ') + ' it suits, as a list'
  return [
    'Suggest ' + kinds + ' for a household to cook at home. Reply with only a JSON array, no other text.',
    'Give at most ' + SUGGEST_MAX_MEALS + ' meals, in this shape: [{"name": a short meal name, "seasons": the seasons it suits best, from ' + SEASONS.join(', ') + ', or [] when it suits all year' + asked + ', "ingredients": [' + INGREDIENT_SHAPE + ']}].',
    'List what needs buying for the meal, and leave out salt, pepper, oil and water.',
    shopLine(shops),
    ...(meals.length > 0 ? ['They already have these meals, so suggest different ones: ' + meals.join(', ') + '.'] : []),
    ...(resting.length > 0 ? ['They no longer make these, so do not suggest them either: ' + resting.join(', ') + '.'] : []),
    ...(all.length === 0 ? ['They have no meals saved yet.'] : []),
    ...prefsLines(currentPrefs(data)),
    'It is ' + season + ' in Australia. Unless they ask for something else, suggest meals that suit the season and use what is in season then.',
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

/** Each named thing in a reply that holds a JSON array; none when it holds no array that can be read. */
export function ideasIn(reply: string): { name: string; entry: Record<string, unknown> }[] {
  const start = reply.indexOf('[')
  const end = reply.lastIndexOf(']')
  if (start === -1 || end <= start) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(reply.slice(start, end + 1))
  } catch {
    return []
  }
  return (Array.isArray(parsed) ? parsed as unknown[] : []).filter(isObject).map((entry) => ({ name: textOf(entry.name, 100), entry })).filter((i) => i.name !== '')
}

/** The ingredients Gemini listed, each tidied, with only shops from `shops`. */
export function readIngredients(value: unknown, shops: string[]): IngredientInput[] {
  const found: IngredientInput[] = []
  for (const item of Array.isArray(value) ? value as unknown[] : []) {
    if (found.length === SUGGEST_MAX_INGREDIENTS) break
    if (!isObject(item)) continue
    const name = textOf(item.name, 100)
    if (name === '') continue
    const shopName = textOf(item.shop, 100).toLowerCase()
    const shop = shops.find((s) => s.toLowerCase() === shopName) ?? ''
    const aisle = AISLES.find((a) => a === item.aisle) ?? 'other'
    found.push({ name, amount: textOf(item.amount, 40), shop, aisle, ...(typeof item.goesOff === 'boolean' ? { checkDate: item.goesOff } : {}) })
  }
  return found
}

/** The new meals in the reply, or null when there are none. */
export function parseSuggestReply(reply: string, data: MenuData): SuggestedMeal[] | null {
  const shops = knownShops(data)
  const taken = new Set(liveMeals(data).map((m) => m.name.toLowerCase()))
  const meals: SuggestedMeal[] = []
  const planned = plannedSlots(data)
  for (const { name, entry } of ideasIn(reply)) {
    if (meals.length === SUGGEST_MAX_MEALS) break
    const ingredients = readIngredients(entry.ingredients, shops)
    if (taken.has(name.toLowerCase()) || ingredients.length === 0) continue
    taken.add(name.toLowerCase())
    const seasons = seasonsIn(entry.seasons)
    const named = slotsIn(entry.goodFor)
    // When it does not say, and dinner is not planned, the idea is for what is.
    const slots = named.length > 0 || planned.includes('dinner') ? named : planned
    meals.push({ name, ingredients, ...(seasons.length === 0 ? {} : { seasons }), ...(slots.length === 0 ? {} : { slots }) })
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
  if (meal.seasons !== undefined) next = setSeasons(next, mealId, meal.seasons, now)
  if (meal.slots !== undefined) next = setGoodFor(next, mealId, meal.slots, now)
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
