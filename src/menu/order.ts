import type { DateString, Meal } from './types.ts'
import { checksDate } from './goesOff.ts'
import { ingredientKey } from './match.ts'

/** The earliest date recorded for the meal's food that goes off soon; food with no date check never moves a meal. */
export function mealUseBy(meal: Meal, bestBefore: Record<string, DateString>): DateString | null {
  let earliest: DateString | null = null
  
  for (const ingredient of meal.ingredients) {
    if (!checksDate(ingredient)) continue
    const key = ingredientKey(ingredient.name)
    const date = bestBefore[key]
    
    if (date !== undefined) {
      if (earliest === null || date < earliest) {
        earliest = date
      }
    }
  }
  
  return earliest
}

export function orderByBestBefore(meals: Meal[], ids: string[], bestBefore: Record<string, DateString>): string[] {
  const useBy = (id: string): DateString | null => {
    const meal = meals.find((m) => m.id === id)
    return meal === undefined ? null : mealUseBy(meal, bestBefore)
  }
  
  return [...ids].sort((a, b) => {
    const x = useBy(a)
    const y = useBy(b)
    if (x === y) return 0
    if (x === null) return 1
    if (y === null) return -1
    return x < y ? -1 : 1
  })
}
