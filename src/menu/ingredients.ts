import { withCheck } from './goesOff.ts'
import { MenuError, type Aisle, type Ingredient } from './types.ts'

export const INGREDIENT_BLANK = 'Write what the ingredient is.'
export const NO_INGREDIENT = 'That ingredient is no longer in the meal.'

/** What the ingredient form gives. */
export interface IngredientInput {
  name: string
  amount: string
  shop: string
  aisle: Aisle
  /** Whether its best-before date is asked for; its name and aisle decide when not given. */
  checkDate?: boolean
}

export function blankIngredient(): IngredientInput {
  return { name: '', amount: '', shop: '', aisle: 'veg' }
}

function made(input: IngredientInput, id: string): Ingredient {
  const name = input.name.trim()
  if (name === '') throw new MenuError(INGREDIENT_BLANK)
  return withCheck({ id, name, amount: input.amount.trim(), shop: input.shop.trim(), aisle: input.aisle }, input.checkDate)
}

/** The list with one more ingredient at the end. */
export function withAdded(list: Ingredient[], input: IngredientInput, id: string): Ingredient[] {
  return [...list, made(input, id)]
}

export function withChanged(list: Ingredient[], id: string, input: IngredientInput): Ingredient[] {
  if (!list.some((i) => i.id === id)) throw new MenuError(NO_INGREDIENT)
  const changed = made(input, id)
  return list.map((i) => (i.id === id ? changed : i))
}

export function withoutOne(list: Ingredient[], id: string): Ingredient[] {
  if (!list.some((i) => i.id === id)) throw new MenuError(NO_INGREDIENT)
  return list.filter((i) => i.id !== id)
}
