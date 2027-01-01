import { scaleAmount } from './addAmounts.ts'
import { NO_MEAL } from './meals.ts'
import { MenuError, type Ingredient, type Meal, type MenuData } from './types.ts'

export const PEOPLE = 'Enter a whole number of people, from 1 to 99.'

/** How many people a meal's amounts are for, and how many to cook it for; null when not given. */
export interface People {
  serves: number | null
  cookFor: number | null
}

const allowed = (n: number | null) => n === null || (Number.isInteger(n) && n >= 1 && n <= 99)

/** Saves both. Cooking for the number the recipe serves, or with no number it serves, needs no change, so it is left out. */
export function setPeople(data: MenuData, id: string, { serves, cookFor }: People, now: Date): MenuData {
  const meal = data.meals.find((m) => m.id === id)
  if (meal === undefined || meal.deleted) throw new MenuError(NO_MEAL)
  if (!allowed(serves) || !allowed(cookFor)) throw new MenuError(PEOPLE)
  const updated: Meal = { ...meal, updatedAt: now.toISOString() }
  delete updated.serves
  delete updated.cookFor
  if (serves !== null) updated.serves = serves
  if (serves !== null && cookFor !== null && cookFor !== serves) updated.cookFor = cookFor
  return { ...data, meals: data.meals.map((m) => (m.id === id ? updated : m)) }
}

/** The meal's ingredients with their amounts changed to suit how many it is cooked for and on how many days; as typed when nothing changes. */
export function cookingIngredients(meal: Pick<Meal, 'ingredients' | 'serves' | 'cookFor'>, days = 1): Ingredient[] {
  const { serves, cookFor } = meal
  const by = (serves === undefined || cookFor === undefined ? 1 : cookFor / serves) * days
  if (by === 1) return meal.ingredients
  return meal.ingredients.map((i) => ({ ...i, amount: scaleAmount(i.amount, by) }))
}
