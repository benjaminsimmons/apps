import { AISLES, MenuError, SEASONS, SLOTS, type Meal, type MenuData, type Season, type Slot } from './types.ts'
import { seasonsIn, seasonsLine, setSeasons } from './season.ts'
import { addIngredient, addMeal, deleteIngredient, deleteMeal, renameMeal, setRecipe, updateIngredient } from './meals.ts'
import type { IngredientInput } from './ingredients.ts'
import { liveMeals } from './views.ts'
import { slotMeals } from './week.ts'
import { SLOT_PLURALS, goodFor, plannedSlots, setGoodFor, slotsIn, slotsLine } from './slots.ts'
import { currentPrefs, prefsLines } from './prefs.ts'

export type MenuBulkAction =
  | { kind: 'addMeal'; name: string; ingredients: IngredientInput[]; recipe?: string; seasons?: Season[]; slots?: Slot[] }
  | { kind: 'renameMeal'; meal: string; name: string }
  | { kind: 'deleteMeal'; meal: string }
  | { kind: 'addIngredient'; meal: string; ingredient: IngredientInput }
  | { kind: 'changeIngredient'; meal: string; ingredient: string; to: IngredientInput }
  | { kind: 'removeIngredient'; meal: string; ingredient: string }
  | { kind: 'setRecipe'; meal: string; recipe: string }
  | { kind: 'setSeasons'; meal: string; seasons: Season[] }
  | { kind: 'setGoodFor'; meal: string; slots: Slot[] }

/** What one bulk change did, so it can be undone: the data just before it and just after it. */
export interface MenuBulkUndo { before: MenuData; after: MenuData }

export const MAX_BULK = 50
export const BULK_UNREADABLE = "Gemini's answer could not be read. Try asking again, in other words."

export function bulkPrompt(request: string, data: MenuData): string {
  const slots = plannedSlots(data)
  const week = slots.map((slot) => ({ kind: slots.length === 1 ? 'meals' : SLOT_PLURALS[slot], names: slotMeals(data, slot).map((m) => m.name) })).filter((w) => w.names.length > 0)
  const meals = liveMeals(data).map((m) => ({
    id: m.id,
    name: m.name,
    ingredients: m.ingredients.map((i) => ({ id: i.id, name: i.name, amount: i.amount, shop: i.shop, aisle: i.aisle })),
    recipe: m.recipe ?? '',
    tags: m.tags ?? [],
    seasons: m.seasons ?? [],
    goodFor: goodFor(m),
    serves: m.serves ?? null,
    minutes: m.minutes ?? null,
  }))
  return [
    "You help change a household's saved meals in Menu planner. Reply with only a JSON array of changes, no other text.",
    'Each change is one of these objects:',
    '{"kind": "addMeal", "name": a new meal name, "ingredients": [ingredient, ...], "recipe": the recipe text, which may be left out, "seasons": as in setSeasons, which may be left out, "goodFor": as in setGoodFor, which may be left out for dinner}',
    '{"kind": "renameMeal", "meal": meal id, "name": the new name}',
    '{"kind": "deleteMeal", "meal": meal id}',
    '{"kind": "addIngredient", "meal": meal id, "ingredient": ingredient}',
    '{"kind": "changeIngredient", "meal": meal id, "ingredient": ingredient id, "to": ingredient}',
    '{"kind": "removeIngredient", "meal": meal id, "ingredient": ingredient id}',
    '{"kind": "setRecipe", "meal": meal id, "recipe": the whole new recipe text}',
    '{"kind": "setSeasons", "meal": meal id, "seasons": the seasons it suits, from ' + SEASONS.join(', ') + ', or [] for all year}',
    '{"kind": "setGoodFor", "meal": meal id, "goodFor": the meals of the day it suits, at least one of ' + SLOTS.join(', ') + '}',
    'An ingredient is {"name": what it is, "amount": how much, such as "500 g", or "", "shop": where it is bought, or "", "aisle": one of ' + AISLES.join(', ') + '}.',
    'Seasons are Australia\'s: summer is December to February.',
    'Give at most ' + MAX_BULK + ' changes. Use only the ids below. If nothing should change, reply [].',
    ...prefsLines(currentPrefs(data)),
    ...(week.length > 0 ? week.map((w) => "This week's " + w.kind + ', in order: ' + w.names.join(', ') + '.') : ['No meals are picked for this week.']),
    'The meals:',
    JSON.stringify(meals),
    'What they asked for:',
    request.trim(),
  ].join('\n')
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function ingredientOf(value: unknown): IngredientInput | null {
  if (!isObject(value) || text(value.name) === '') return null
  const aisle = AISLES.find((a) => a === value.aisle) ?? 'other'
  return { name: text(value.name), amount: text(value.amount), shop: text(value.shop), aisle }
}

function toAction(raw: unknown, data: MenuData): MenuBulkAction | null {
  if (!isObject(raw)) return null
  const meal: Meal | undefined = liveMeals(data).find((m) => m.id === raw.meal)
  const has = (id: unknown): boolean => meal !== undefined && meal.ingredients.some((i) => i.id === id)
  switch (raw.kind) {
    case 'addMeal': {
      if (text(raw.name) === '') return null
      const ingredients = Array.isArray(raw.ingredients) ? raw.ingredients.map(ingredientOf).filter((i): i is IngredientInput => i !== null) : []
      const action: MenuBulkAction = { kind: 'addMeal', name: text(raw.name), ingredients }
      if (text(raw.recipe) !== '') action.recipe = text(raw.recipe)
      const seasons = seasonsIn(raw.seasons)
      if (seasons.length > 0) action.seasons = seasons
      const slots = slotsIn(raw.goodFor)
      if (slots.length > 0) action.slots = slots
      return action
    }
    case 'renameMeal':
      return meal !== undefined && text(raw.name) !== '' ? { kind: 'renameMeal', meal: meal.id, name: text(raw.name) } : null
    case 'deleteMeal':
      return meal !== undefined ? { kind: 'deleteMeal', meal: meal.id } : null
    case 'addIngredient': {
      const ingredient = ingredientOf(raw.ingredient)
      return meal !== undefined && ingredient !== null ? { kind: 'addIngredient', meal: meal.id, ingredient } : null
    }
    case 'changeIngredient': {
      const to = ingredientOf(raw.to)
      return meal !== undefined && has(raw.ingredient) && to !== null ? { kind: 'changeIngredient', meal: meal.id, ingredient: String(raw.ingredient), to } : null
    }
    case 'removeIngredient':
      return meal !== undefined && has(raw.ingredient) ? { kind: 'removeIngredient', meal: meal.id, ingredient: String(raw.ingredient) } : null
    case 'setRecipe':
      return meal !== undefined && typeof raw.recipe === 'string' ? { kind: 'setRecipe', meal: meal.id, recipe: raw.recipe.trim() } : null
    case 'setSeasons': {
      const seasons = seasonsIn(raw.seasons)
      return meal !== undefined && Array.isArray(raw.seasons) && (seasons.length > 0 || raw.seasons.length === 0) ? { kind: 'setSeasons', meal: meal.id, seasons } : null
    }
    case 'setGoodFor': {
      const slots = slotsIn(raw.goodFor)
      return meal !== undefined && slots.length > 0 ? { kind: 'setGoodFor', meal: meal.id, slots } : null
    }
    default:
      return null
  }
}

/** The changes in Gemini's answer that Menu planner can make; throws `MenuError(BULK_UNREADABLE)` when the answer holds no JSON array. */
export function parseBulk(reply: string, data: MenuData): MenuBulkAction[] {
  const start = reply.indexOf('[')
  const end = reply.lastIndexOf(']')
  if (start < 0 || end < start) throw new MenuError(BULK_UNREADABLE)
  let parsed: unknown
  try {
    parsed = JSON.parse(reply.slice(start, end + 1))
  } catch {
    throw new MenuError(BULK_UNREADABLE)
  }
  if (!Array.isArray(parsed)) throw new MenuError(BULK_UNREADABLE)
  return parsed.map((raw) => toAction(raw, data)).filter((a): a is MenuBulkAction => a !== null).slice(0, MAX_BULK)
}

function count(n: number, one: string): string {
  return n === 1 ? '1 ' + one : n + ' ' + one + 's'
}

function shown(i: IngredientInput): string {
  return i.amount === '' ? i.name : i.name + ' (' + i.amount + ')'
}

/** The change in plain words, for its tick box. */
export function describeBulk(action: MenuBulkAction, data: MenuData): string {
  if (action.kind === 'addMeal') {
    return 'Add the meal "' + action.name + '" with ' + count(action.ingredients.length, 'ingredient') + (action.recipe !== undefined ? ' and its recipe' : '') + (action.seasons !== undefined ? ', for ' + (seasonsLine(action).toLowerCase() || 'all year') : '') + (action.slots !== undefined ? ', good for ' + slotsLine(action).toLowerCase() : '')
  }
  const meal = liveMeals(data).find((m) => m.id === action.meal)
  const name = '"' + (meal?.name ?? action.meal) + '"'
  const ingredient = (id: string): string => meal?.ingredients.find((i) => i.id === id)?.name ?? id
  switch (action.kind) {
    case 'renameMeal': return 'Rename ' + name + ' to "' + action.name + '"'
    case 'deleteMeal': return 'Delete the meal ' + name
    case 'addIngredient': return 'Add ' + shown(action.ingredient) + ' to ' + name
    case 'changeIngredient': return 'Change ' + ingredient(action.ingredient) + ' in ' + name + ' to ' + shown(action.to)
    case 'removeIngredient': return 'Remove ' + ingredient(action.ingredient) + ' from ' + name
    case 'setRecipe': return 'Write a new recipe for ' + name
    case 'setSeasons': return 'Mark ' + name + ' for ' + (seasonsLine(action).toLowerCase() || 'all year')
    case 'setGoodFor': return 'Mark ' + name + ' as good for ' + slotsLine(action).toLowerCase()
  }
}

/** Deletions start unticked; everything else starts ticked. */
export function startsTicked(action: MenuBulkAction): boolean {
  return action.kind !== 'deleteMeal' && action.kind !== 'removeIngredient'
}

/** Makes every change in order, as one change; a change that fails throws, so nothing is made. */
export function applyBulk(data: MenuData, actions: MenuBulkAction[], newId: () => string, now: Date): MenuData {
  let d = data
  for (const a of actions) {
    if (a.kind === 'addMeal') {
      const id = newId()
      d = addMeal(d, a.name, now, id)
      for (const ingredient of a.ingredients) d = addIngredient(d, id, ingredient, now, newId())
      if (a.recipe !== undefined) d = setRecipe(d, id, a.recipe, now)
      if (a.seasons !== undefined) d = setSeasons(d, id, a.seasons, now)
      if (a.slots !== undefined) d = setGoodFor(d, id, a.slots, now)
    } else if (a.kind === 'renameMeal') d = renameMeal(d, a.meal, a.name, now)
    else if (a.kind === 'deleteMeal') d = deleteMeal(d, a.meal, now)
    else if (a.kind === 'addIngredient') d = addIngredient(d, a.meal, a.ingredient, now, newId())
    else if (a.kind === 'changeIngredient') {
      // Gemini is not told of "Check its best-before date", so a choice made by hand stays.
      const was = d.meals.find((m) => m.id === a.meal)?.ingredients.find((i) => i.id === a.ingredient)
      d = updateIngredient(d, a.meal, a.ingredient, { ...a.to, checkDate: was?.checkDate }, now)
    } else if (a.kind === 'removeIngredient') d = deleteIngredient(d, a.meal, a.ingredient, now)
    else if (a.kind === 'setSeasons') d = setSeasons(d, a.meal, a.seasons, now)
    else if (a.kind === 'setGoodFor') d = setGoodFor(d, a.meal, a.slots, now)
    else d = setRecipe(d, a.meal, a.recipe, now)
  }
  return d
}

function putBack<T extends { id: string; updatedAt: string; deleted?: boolean }>(before: T[], after: T[], current: T[], stamp: string): T[] {
  const was = new Map(before.map((r) => [r.id, r]))
  const out = [...current]
  for (const a of after) {
    const b = was.get(a.id)
    if (b && JSON.stringify(b) === JSON.stringify(a)) continue
    const back: T = b ? { ...b, updatedAt: stamp } : { ...(current.find((r) => r.id === a.id) ?? a), deleted: true, updatedAt: stamp }
    const i = out.findIndex((r) => r.id === a.id)
    if (i >= 0) out[i] = back
    else out.push(back)
  }
  return out
}

/** Puts back every meal and week the bulk change touched, as it was before, and deletes the meals it added. */
export function undoBulk(undo: MenuBulkUndo, current: MenuData, now: Date): MenuData {
  const stamp = now.toISOString()
  return { ...current, meals: putBack(undo.before.meals, undo.after.meals, current.meals, stamp), weeks: putBack(undo.before.weeks, undo.after.weeks, current.weeks, stamp) }
}
