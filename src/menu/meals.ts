import { touch } from '../shared/records.ts'
import { withCheck } from './goesOff.ts'
import { MenuError, WEEK_ID } from './types.ts'
import type { Aisle, Meal, MenuData } from './types.ts'

export const MEAL_NAME_BLANK = 'Give the meal a name.'
export const MEAL_NAME_LONG = 'Keep the meal name under 100 characters.'
export const MEAL_NAME_TAKEN = 'There is already a meal with that name.'
export const NO_MEAL = 'That meal no longer exists.'
export const INGREDIENT_BLANK = 'Write what the ingredient is.'
export const NO_INGREDIENT = 'That ingredient is no longer in the meal.'
export const RECIPE_LONG = 'Keep the recipe under 10,000 characters.'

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
  
  let updatedWeeks = data.weeks
  const week = data.weeks.find(w => w.id === WEEK_ID && !w.deleted)
  if (week && week.mealIds.includes(id)) {
    const updatedWeek = touch({
      ...week,
      mealIds: week.mealIds.filter(mealId => mealId !== id)
    }, now)
    updatedWeeks = data.weeks.map(w => w.id === WEEK_ID ? updatedWeek : w)
  }
  
  return {
    ...data,
    meals: updatedMeals,
    weeks: updatedWeeks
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

export function addIngredient(data: MenuData, mealId: string, input: IngredientInput, now: Date, id: string): MenuData {
  const meal = data.meals.find(m => m.id === mealId)
  if (!meal || meal.deleted) {
    throw new MenuError(NO_MEAL)
  }
  
  const trimmedName = input.name.trim()
  if (trimmedName === '') {
    throw new MenuError(INGREDIENT_BLANK)
  }
  
  const ingredient = withCheck({
    id,
    name: trimmedName,
    amount: input.amount.trim(),
    shop: input.shop.trim(),
    aisle: input.aisle
  }, input.checkDate)
  
  const updatedMeal = touch({
    ...meal,
    ingredients: [...meal.ingredients, ingredient]
  }, now)
  
  return {
    ...data,
    meals: data.meals.map(m => m.id === mealId ? updatedMeal : m)
  }
}

export function updateIngredient(data: MenuData, mealId: string, ingredientId: string, input: IngredientInput, now: Date): MenuData {
  const meal = data.meals.find(m => m.id === mealId)
  if (!meal || meal.deleted) {
    throw new MenuError(NO_MEAL)
  }
  
  const ingredientIndex = meal.ingredients.findIndex(i => i.id === ingredientId)
  if (ingredientIndex === -1) {
    throw new MenuError(NO_INGREDIENT)
  }
  
  const trimmedName = input.name.trim()
  if (trimmedName === '') {
    throw new MenuError(INGREDIENT_BLANK)
  }
  
  const updatedIngredient = withCheck({
    id: ingredientId,
    name: trimmedName,
    amount: input.amount.trim(),
    shop: input.shop.trim(),
    aisle: input.aisle
  }, input.checkDate)
  
  const updatedMeal = touch({
    ...meal,
    ingredients: meal.ingredients.map((i, idx) => idx === ingredientIndex ? updatedIngredient : i)
  }, now)
  
  return {
    ...data,
    meals: data.meals.map(m => m.id === mealId ? updatedMeal : m)
  }
}

export function deleteIngredient(data: MenuData, mealId: string, ingredientId: string, now: Date): MenuData {
  const meal = data.meals.find(m => m.id === mealId)
  if (!meal || meal.deleted) {
    throw new MenuError(NO_MEAL)
  }
  
  const ingredientIndex = meal.ingredients.findIndex(i => i.id === ingredientId)
  if (ingredientIndex === -1) {
    throw new MenuError(NO_INGREDIENT)
  }
  
  const updatedMeal = touch({
    ...meal,
    ingredients: meal.ingredients.filter((_, idx) => idx !== ingredientIndex)
  }, now)
  
  return {
    ...data,
    meals: data.meals.map(m => m.id === mealId ? updatedMeal : m)
  }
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
