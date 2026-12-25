import type { Meal } from './types.ts'

/** Which meals the meal list shows. */
export type MealShow = 'active' | 'inactive' | 'all'

export const MEAL_SHOWS: MealShow[] = ['active', 'inactive', 'all']

export const MEAL_SHOW_LABELS: Record<MealShow, string> = {
  active: 'Active meals', inactive: 'Inactive meals', all: 'All meals',
}

/** True unless the meal was made inactive. */
export function isActive(meal: Meal): boolean {
  return meal.inactive !== true
}

/** The meals to show, in the order given, as a new array; `meals` is never changed. */
export function showMeals(meals: Meal[], show: MealShow): Meal[] {
  if (show === 'all') return [...meals]
  return meals.filter((m) => isActive(m) === (show === 'active'))
}
