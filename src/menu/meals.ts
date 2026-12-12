import { touch } from '../shared/records.ts'
import { MenuError, WEEK_ID } from './types.ts'
import type { Aisle, MenuData } from './types.ts'

/** What the ingredient form gives. */
export interface IngredientInput {
  name: string
  amount: string
  shop: string
  aisle: Aisle
}

export const MEAL_NAME_BLANK = 'Give the meal a name.'
export const MEAL_NAME_LONG = 'Keep the meal name under 100 characters.'
export const MEAL_NAME_TAKEN = 'There is already a meal with that name.'
export const NO_MEAL = 'That meal no longer exists.'
export const INGREDIENT_BLANK = 'Write what the ingredient is.'
export const NO_INGREDIENT = 'That ingredient is no longer in the meal.'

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
  if (data.meals.some(m => !m.deleted && m.name.toLowerCase() === trimmedName.toLowerCase() && m.id !== id)) {
    throw new MenuError(MEAL_NAME_TAKEN)
  }
  
  const newMeal = {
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
  
  const existingNames = data.meals
    .filter(m => !m.deleted && m.id !== id)
    .map(m => m.name.toLowerCase())
  
  if (existingNames.includes(trimmedName.toLowerCase())) {
    throw new MenuError(MEAL_NAME_TAKEN)
  }
  
  const updatedMeals = data.meals.map(m => 
    m.id === id ? touch({ ...m, name: trimmedName }, now) : m
  )
  
  return { ...data, meals: updatedMeals }
}

export function deleteMeal(data: MenuData, id: string, now: Date): MenuData {
  const meal = data.meals.find(m => m.id === id)
  if (!meal || meal.deleted) {
    throw new MenuError(NO_MEAL)
  }
  
  const updatedMeals = data.meals.map(m => 
    m.id === id ? { ...m, deleted: true, updatedAt: now.toISOString() } : m
  )
  
  const week = data.weeks.find(w => w.id === WEEK_ID && !w.deleted)
  let updatedWeeks = data.weeks
  
  if (week && week.mealIds.includes(id)) {
    const updatedMealIds = week.mealIds.filter(mealId => mealId !== id)
    const updatedWeek = touch({ ...week, mealIds: updatedMealIds }, now)
    updatedWeeks = data.weeks.map(w => w.id === WEEK_ID ? updatedWeek : w)
  }
  
  return { ...data, meals: updatedMeals, weeks: updatedWeeks }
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
  
  const ingredient = {
    id,
    name: trimmedName,
    amount: input.amount.trim(),
    shop: input.shop.trim(),
    aisle: input.aisle
  }
  
  const updatedMeals = data.meals.map(m => 
    m.id === mealId ? touch({ ...m, ingredients: [...m.ingredients, ingredient] }, now) : m
  )
  
  return { ...data, meals: updatedMeals }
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
  
  const updatedIngredients = meal.ingredients.map((ingredient, index) => 
    index === ingredientIndex ? {
      id: ingredientId,
      name: trimmedName,
      amount: input.amount.trim(),
      shop: input.shop.trim(),
      aisle: input.aisle
    } : ingredient
  )
  
  const updatedMeals = data.meals.map(m => 
    m.id === mealId ? touch({ ...m, ingredients: updatedIngredients }, now) : m
  )
  
  return { ...data, meals: updatedMeals }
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
  
  const updatedIngredients = meal.ingredients.filter((_, index) => index !== ingredientIndex)
  
  const updatedMeals = data.meals.map(m => 
    m.id === mealId ? touch({ ...m, ingredients: updatedIngredients }, now) : m
  )
  
  return { ...data, meals: updatedMeals }
}
