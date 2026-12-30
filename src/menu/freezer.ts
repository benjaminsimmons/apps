import { addMonths, isValidDate, todayString } from '../shared/dates.ts'
import { byName, live, touch } from '../shared/records.ts'
import { withAdded, withChanged, withoutOne, type IngredientInput } from './ingredients.ts'
import { RECIPE_LONG } from './meals.ts'
import { MenuError, type Batch, type DateString, type FreezerItem, type FreezerKind, type MenuData } from './types.ts'

/** What the form for a snack or dessert gives. */
export interface FreezerInput {
  name: string
  kind: FreezerKind
  makes: number
  low: number
  months: number
}

export const FREEZER_NAME = 'Give the snack or dessert a name.'
export const FREEZER_TAKEN = 'There is already a snack or dessert with that name.'
export const NO_FREEZER_ITEM = 'That snack or dessert no longer exists.'
export const PORTIONS = 'Enter a whole number of portions, from 1 to 200.'
export const LOW = 'Enter a whole number from 0 to 99 for when to make more.'
export const MONTHS = 'Enter a whole number of months, from 1 to 24.'
export const MADE_DATE = 'Enter the day you made it, today or earlier.'
export const NONE_LEFT = 'There are none left in the freezer.'
export const NO_BATCH = 'That batch is no longer in the freezer.'
export const NEW_ITEM: FreezerInput = { name: '', kind: 'snack', makes: 12, low: 2, months: 3 }

const whole = (n: number, least: number, most: number): boolean => Number.isInteger(n) && n >= least && n <= most

export function liveFreezer(data: MenuData): FreezerItem[] {
  return live(data.freezer ?? []).sort(byName)
}

/** Portions in the freezer now, from every batch. */
export function portionsLeft(item: FreezerItem): number {
  return item.batches.reduce((sum, b) => sum + b.left, 0)
}

/** The last day a batch is at its best. */
export function bestBy(item: FreezerItem, batch: Batch): DateString {
  return addMonths(batch.made, item.months)
}

/** The snacks and desserts to make more of: as few left as the person set, or fewer, and no batch planned. */
export function runningLow(data: MenuData): FreezerItem[] {
  return liveFreezer(data).filter((i) => i.toMake !== true && portionsLeft(i) <= i.low)
}

function clean(data: MenuData, input: FreezerInput, id: string): FreezerInput {
  const name = input.name.trim().slice(0, 100)
  if (name === '') throw new MenuError(FREEZER_NAME)
  if (liveFreezer(data).some((i) => i.id !== id && i.name.toLowerCase() === name.toLowerCase())) throw new MenuError(FREEZER_TAKEN)
  if (!whole(input.makes, 1, 200)) throw new MenuError(PORTIONS)
  if (!whole(input.low, 0, 99)) throw new MenuError(LOW)
  if (!whole(input.months, 1, 24)) throw new MenuError(MONTHS)
  return { name, kind: input.kind, makes: input.makes, low: input.low, months: input.months }
}

export function findFreezer(data: MenuData, id: string): FreezerItem {
  const item = liveFreezer(data).find((i) => i.id === id)
  if (item === undefined) throw new MenuError(NO_FREEZER_ITEM)
  return item
}

/** The data with one snack or dessert changed. */
export function changeFreezer(data: MenuData, id: string, now: Date, change: (item: FreezerItem) => FreezerItem): MenuData {
  const next = touch(change(findFreezer(data, id)), now)
  return { ...data, freezer: (data.freezer ?? []).map((i) => (i.id === id ? next : i)) }
}

export function addFreezer(data: MenuData, input: FreezerInput, now: Date, id: string): MenuData {
  const item: FreezerItem = { id, updatedAt: now.toISOString(), ...clean(data, input, id), ingredients: [], batches: [] }
  return { ...data, freezer: [...(data.freezer ?? []), item] }
}

export function updateFreezer(data: MenuData, id: string, input: FreezerInput, now: Date): MenuData {
  return changeFreezer(data, id, now, (i) => ({ ...i, ...clean(data, input, id) }))
}

export function deleteFreezer(data: MenuData, id: string, now: Date): MenuData {
  return changeFreezer(data, id, now, (i) => ({ ...i, deleted: true }))
}

export function setFreezerRecipe(data: MenuData, id: string, recipe: string, now: Date): MenuData {
  const text = recipe.trim()
  if (text.length > 10000) throw new MenuError(RECIPE_LONG)
  return changeFreezer(data, id, now, (i) => {
    const next = { ...i, recipe: text }
    if (text === '') delete (next as FreezerItem).recipe
    return next
  })
}

export function addFreezerIngredient(data: MenuData, id: string, input: IngredientInput, now: Date, ingredientId: string): MenuData {
  return changeFreezer(data, id, now, (i) => ({ ...i, ingredients: withAdded(i.ingredients, input, ingredientId) }))
}

export function updateFreezerIngredient(data: MenuData, id: string, ingredientId: string, input: IngredientInput, now: Date): MenuData {
  return changeFreezer(data, id, now, (i) => ({ ...i, ingredients: withChanged(i.ingredients, ingredientId, input) }))
}

export function deleteFreezerIngredient(data: MenuData, id: string, ingredientId: string, now: Date): MenuData {
  return changeFreezer(data, id, now, (i) => ({ ...i, ingredients: withoutOne(i.ingredients, ingredientId) }))
}

/** The batches with `more` portions added to the one made that day, oldest first, leaving out empty ones. */
function withPortions(batches: Batch[], made: DateString, more: number): Batch[] {
  const had = batches.find((b) => b.made === made)?.left ?? 0
  return [...batches.filter((b) => b.made !== made), { made, left: had + more }].filter((b) => b.left > 0).sort((a, b) => a.made.localeCompare(b.made))
}

/** Puts a batch just made in the freezer, and takes its ingredients off the shopping list. */
export function madeBatch(data: MenuData, id: string, portions: number, made: DateString, now: Date): MenuData {
  if (!whole(portions, 1, 200)) throw new MenuError(PORTIONS)
  if (!isValidDate(made) || made > todayString(now)) throw new MenuError(MADE_DATE)
  return changeFreezer(data, id, now, (i) => {
    const next = { ...i, batches: withPortions(i.batches, made, portions) }
    delete next.toMake
    return next
  })
}

/** Takes one portion out, from the oldest batch. */
export function takeOne(data: MenuData, id: string, now: Date): MenuData {
  return changeFreezer(data, id, now, (i) => {
    if (i.batches.length === 0) throw new MenuError(NONE_LEFT)
    return { ...i, batches: withPortions(i.batches, i.batches[0].made, -1) }
  })
}

/** Puts one portion back in the batch made that day. */
export function putBack(data: MenuData, id: string, made: DateString, now: Date): MenuData {
  return changeFreezer(data, id, now, (i) => ({ ...i, batches: withPortions(i.batches, made, 1) }))
}

/** Corrects how many portions of a batch are left; 0 takes the batch out. */
export function countBatch(data: MenuData, id: string, made: DateString, left: number, now: Date): MenuData {
  if (!whole(left, 0, 400)) throw new MenuError('Enter a whole number of portions, from 0 to 400.')
  return changeFreezer(data, id, now, (i) => {
    const batch = i.batches.find((b) => b.made === made)
    if (batch === undefined) throw new MenuError(NO_BATCH)
    return { ...i, batches: withPortions(i.batches, made, left - batch.left) }
  })
}
