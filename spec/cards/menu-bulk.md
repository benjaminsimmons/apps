# menu bulk.ts

**File:** `src/menu/bulk.ts`
**Tests:** `tests/menu-bulk.test.ts`
**Depends on:** `src/menu/types.ts`, `src/menu/meals.ts`, `src/menu/views.ts`, `src/menu/week.ts`, `src/menu/prefs.ts`

## Purpose
Changing meals in bulk by asking Gemini in plain words ("Bulk edits with Gemini like the planner function. Free text
plus context of all menus ingredients meals and preferences plus apply changes and undo"): the request sent, reading
Gemini's answer as changes Menu planner already makes, each change in plain words for a tick box, making the ticked
ones as one change, and undoing it. Built like Planner's `src/planner/bulk.ts`. Pure functions.

## Interface
```ts
import type { MenuData } from './types.ts'
import type { IngredientInput } from './meals.ts'

export type MenuBulkAction =
  | { kind: 'addMeal'; name: string; ingredients: IngredientInput[]; recipe?: string }
  | { kind: 'renameMeal'; meal: string; name: string }
  | { kind: 'deleteMeal'; meal: string }
  | { kind: 'addIngredient'; meal: string; ingredient: IngredientInput }
  | { kind: 'changeIngredient'; meal: string; ingredient: string; to: IngredientInput }
  | { kind: 'removeIngredient'; meal: string; ingredient: string }
  | { kind: 'setRecipe'; meal: string; recipe: string }

export interface MenuBulkUndo { before: MenuData; after: MenuData }
export const MAX_BULK = 50
export const BULK_UNREADABLE: string
export function bulkPrompt(request: string, data: MenuData): string
export function parseBulk(reply: string, data: MenuData): MenuBulkAction[]
export function describeBulk(action: MenuBulkAction, data: MenuData): string
export function startsTicked(action: MenuBulkAction): boolean
export function applyBulk(data: MenuData, actions: MenuBulkAction[], newId: () => string, now: Date): MenuData
export function undoBulk(undo: MenuBulkUndo, current: MenuData, now: Date): MenuData
```

## Rules
- **prompt**: `bulkPrompt` gives the lines in the Shape: the reply format, the seven kinds of change, the ingredient shape, the limit, the food preferences (`prefsLines(currentPrefs(data))`), this week's meals, every live meal as one line of JSON (id, name, ingredients with their ids, recipe, tags, serves, minutes), then `What they asked for:` and the trimmed request.
- **parse**: `parseBulk` reads the JSON array from the first `[` to the last `]`; no array, or text that is not JSON, throws `MenuError(BULK_UNREADABLE)`. Each entry becomes a change only when it is complete and names live meals and their ingredients by id; anything else is dropped. Text is trimmed; an ingredient's missing amount and shop become `''` and an unknown aisle becomes `other`. At most `MAX_BULK` changes.
- **describe**: `describeBulk` gives each change in plain words, using the meal's and ingredient's names, exactly as in the Shape.
- **tick**: deleting a meal and removing an ingredient start unticked; everything else starts ticked.
- **apply**: `applyBulk` makes the changes in order with the functions in `./meals.ts`, so the usual checks apply; one failing change throws, and the page then makes none of them.
- **undo**: `undoBulk` puts every meal and week the change touched back as it was before, stamped `now`, and marks the meals it added deleted.

## Shape
The whole file, exactly:
```ts
import { AISLES, MenuError, type Meal, type MenuData } from './types.ts'
import { addIngredient, addMeal, deleteIngredient, deleteMeal, renameMeal, setRecipe, updateIngredient, type IngredientInput } from './meals.ts'
import { liveMeals } from './views.ts'
import { weekMeals } from './week.ts'
import { currentPrefs, prefsLines } from './prefs.ts'

export type MenuBulkAction =
  | { kind: 'addMeal'; name: string; ingredients: IngredientInput[]; recipe?: string }
  | { kind: 'renameMeal'; meal: string; name: string }
  | { kind: 'deleteMeal'; meal: string }
  | { kind: 'addIngredient'; meal: string; ingredient: IngredientInput }
  | { kind: 'changeIngredient'; meal: string; ingredient: string; to: IngredientInput }
  | { kind: 'removeIngredient'; meal: string; ingredient: string }
  | { kind: 'setRecipe'; meal: string; recipe: string }

/** What one bulk change did, so it can be undone: the data just before it and just after it. */
export interface MenuBulkUndo { before: MenuData; after: MenuData }

export const MAX_BULK = 50
export const BULK_UNREADABLE = "Gemini's answer could not be read. Try asking again, in other words."

export function bulkPrompt(request: string, data: MenuData): string {
  const week = weekMeals(data).map((m) => m.name)
  const meals = liveMeals(data).map((m) => ({
    id: m.id,
    name: m.name,
    ingredients: m.ingredients.map((i) => ({ id: i.id, name: i.name, amount: i.amount, shop: i.shop, aisle: i.aisle })),
    recipe: m.recipe ?? '',
    tags: m.tags ?? [],
    serves: m.serves ?? null,
    minutes: m.minutes ?? null,
  }))
  return [
    "You help change a household's saved meals in Menu planner. Reply with only a JSON array of changes, no other text.",
    'Each change is one of these objects:',
    '{"kind": "addMeal", "name": a new meal name, "ingredients": [ingredient, ...], "recipe": the recipe text, which may be left out}',
    '{"kind": "renameMeal", "meal": meal id, "name": the new name}',
    '{"kind": "deleteMeal", "meal": meal id}',
    '{"kind": "addIngredient", "meal": meal id, "ingredient": ingredient}',
    '{"kind": "changeIngredient", "meal": meal id, "ingredient": ingredient id, "to": ingredient}',
    '{"kind": "removeIngredient", "meal": meal id, "ingredient": ingredient id}',
    '{"kind": "setRecipe", "meal": meal id, "recipe": the whole new recipe text}',
    'An ingredient is {"name": what it is, "amount": how much, such as "500 g", or "", "shop": where it is bought, or "", "aisle": one of ' + AISLES.join(', ') + '}.',
    'Give at most ' + MAX_BULK + ' changes. Use only the ids below. If nothing should change, reply [].',
    ...prefsLines(currentPrefs(data)),
    week.length > 0 ? "This week's meals, in order: " + week.join(', ') + '.' : 'No meals are picked for this week.',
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
    return 'Add the meal "' + action.name + '" with ' + count(action.ingredients.length, 'ingredient') + (action.recipe !== undefined ? ' and its recipe' : '')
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
    } else if (a.kind === 'renameMeal') d = renameMeal(d, a.meal, a.name, now)
    else if (a.kind === 'deleteMeal') d = deleteMeal(d, a.meal, now)
    else if (a.kind === 'addIngredient') d = addIngredient(d, a.meal, a.ingredient, now, newId())
    else if (a.kind === 'changeIngredient') d = updateIngredient(d, a.meal, a.ingredient, a.to, now)
    else if (a.kind === 'removeIngredient') d = deleteIngredient(d, a.meal, a.ingredient, now)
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
```

## Out of scope
Sending the request (the page does that with `askGemini`), the page itself (`./BulkView.tsx`).
