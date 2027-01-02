import { touch } from '../shared/records.ts'
import { withAdded, withChanged, withoutOne, type IngredientInput } from './ingredients.ts'
import { MenuError } from './types.ts'
import { isOpen } from './plans.ts'
import { withoutMeals } from './weekLists.ts'
import type { Ingredient, Meal, MenuData } from './types.ts'

export const MEAL_NAME_BLANK = 'Give the meal a name.'
export const MEAL_NAME_LONG = 'Keep the meal name under 100 characters.'
export const MEAL_NAME_TAKEN = 'There is already a meal with that name.'
export const NO_MEAL = 'That meal no longer exists.'
export const RECIPE_LONG = 'Keep the recipe under 10,000 characters.'

/** The meal with that id; refused when it is missing or deleted. */
export function findMeal(data: MenuData, id: string): Meal {
  const meal = data.meals.find((m) => m.id === id)
  if (!meal || meal.deleted) throw new MenuError(NO_MEAL)
  return meal
}

export function addMeal(data: MenuData, name: string, now: Date, id: string): MenuData {
  const trimmedName = name.trim()
  if (trimmedName === '') {
    throw new MenuError(MEAL_NAME_BLANK)
  }
  if (trimmedName.length > 100) {
    throw new MenuError(MEAL_NAME_LONG)
  }
  if (data.meals.some(m => !m.deleted && m.name.toLowerCase() === trimmedName.toLowerCase())) {
    throw new MenuError(MEAL_NAME_TAKEN)
  }
  
  const newMeal: Meal = {
    id,
    name: trimmedName,
    ingredients: [],
    updatedAt: now.toISOString()
  }
  
  return {
    ...data,
    meals: [...data.meals, newMeal]
  }
}

export function renameMeal(data: MenuData, id: string, name: string, now: Date): MenuData {
  const meal = data.meals.find(m => m.id === id)
  if (!meal || meal.deleted) {
    throw new MenuError(NO_MEAL)
  }
  
  const trimmedName = name.trim()
  if (trimmedName === '') {
    throw new MenuError(MEAL_NAME_BLANK)
  }
  if (trimmedName.length > 100) {
    throw new MenuError(MEAL_NAME_LONG)
  }
  if (data.meals.some(m => !m.deleted && m.id !== id && m.name.toLowerCase() === trimmedName.toLowerCase())) {
    throw new MenuError(MEAL_NAME_TAKEN)
  }
  
  const updatedMeal = touch({ ...meal, name: trimmedName }, now)
  
  return {
    ...data,
    meals: data.meals.map(m => m.id === id ? updatedMeal : m)
  }
}

export function deleteMeal(data: MenuData, id: string, now: Date): MenuData {
  const meal = data.meals.find(m => m.id === id)
  if (!meal || meal.deleted) {
    throw new MenuError(NO_MEAL)
  }
  
  const updatedMeal = touch({ ...meal, deleted: true }, now)
  const updatedMeals = data.meals.map(m => m.id === id ? updatedMeal : m)
  
  return {
    ...data,
    meals: updatedMeals,
    weeks: data.weeks.map((w) => (isOpen(data, w) ? withoutMeals(w, [id], now) : w))
  }
}

export function setRecipe(data: MenuData, id: string, recipe: string, now: Date): MenuData {
  const meal = data.meals.find(m => m.id === id)
  if (!meal || meal.deleted) {
    throw new MenuError(NO_MEAL)
  }
  
  const trimmedRecipe = recipe.trim()
  if (trimmedRecipe.length > 10000) {
    throw new MenuError(RECIPE_LONG)
  }
  
  let updatedMeal: Meal
  if (trimmedRecipe === '') {
    updatedMeal = { ...meal }
    delete updatedMeal.recipe
  } else {
    updatedMeal = { ...meal, recipe: trimmedRecipe }
  }
  
  updatedMeal.updatedAt = now.toISOString()
  
  return {
    ...data,
    meals: data.meals.map(m => m.id === id ? updatedMeal : m)
  }
}

/** The data with one meal's ingredients changed. */
function changeIngredients(data: MenuData, mealId: string, now: Date, change: (list: Ingredient[]) => Ingredient[]): MenuData {
  const meal = data.meals.find((m) => m.id === mealId)
  if (!meal || meal.deleted) throw new MenuError(NO_MEAL)
  const updated = touch({ ...meal, ingredients: change(meal.ingredients) }, now)
  return { ...data, meals: data.meals.map((m) => (m.id === mealId ? updated : m)) }
}

export function addIngredient(data: MenuData, mealId: string, input: IngredientInput, now: Date, id: string): MenuData {
  return changeIngredients(data, mealId, now, (list) => withAdded(list, input, id))
}

export function updateIngredient(data: MenuData, mealId: string, ingredientId: string, input: IngredientInput, now: Date): MenuData {
  return changeIngredients(data, mealId, now, (list) => withChanged(list, ingredientId, input))
}

export function deleteIngredient(data: MenuData, mealId: string, ingredientId: string, now: Date): MenuData {
  return changeIngredients(data, mealId, now, (list) => withoutOne(list, ingredientId))
}

/** Marks a meal as a favourite, or not. The data is given back unchanged when it already is as asked. */
export function setFavourite(data: MenuData, id: string, on: boolean, now: Date): MenuData {
  const meal = data.meals.find((m) => m.id === id)
  if (!meal || meal.deleted) throw new MenuError(NO_MEAL)
  if ((meal.favourite === true) === on) return data
  const updated: Meal = { ...meal, updatedAt: now.toISOString() }
  if (on) updated.favourite = true
  else delete updated.favourite
  return { ...data, meals: data.meals.map((m) => (m.id === id ? updated : m)) }
}
