import type { DateString, Ingredient, Meal, MenuData } from './types.ts'
import { live } from '../shared/records.ts'
import { addDays } from '../planner/dates.ts'
import { dayLabel } from '../trip/views.ts'
import { ingredientKey } from './match.ts'
import { mealUseBy } from './order.ts'
import { currentWeek, weekMeals } from './week.ts'
import { AISLE_LABELS } from './types.ts'

export interface PlanDay {
  date: DateString
  /** For example `Mon 4 Jan`. */
  label: string
  meal: Meal
  /** The meal's earliest best-before date, or null when none is recorded. */
  useBy: DateString | null
  /** True when that date is before the day the meal is eaten. */
  late: boolean
}

export interface WeekItem {
  /** `ingredientKey(name)`. */
  key: string
  name: string
  /** Its best-before date, or `''` when none is recorded. */
  date: DateString
}

export function liveMeals(data: MenuData): Meal[] {
  return live(data.meals).sort((a, b) => a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1)
}

export function planDays(data: MenuData): PlanDay[] {
  const week = currentWeek(data)
  if (!week) return []
  
  const meals = weekMeals(data)
  
  return meals.map((meal, i) => {
    const date = addDays(week.start, i)
    const label = dayLabel(date)
    const useBy = mealUseBy(meal, week.bestBefore)
    const late = useBy !== null && useBy < date
    
    return { date, label, meal, useBy, late }
  })
}

export function weekItems(data: MenuData): WeekItem[] {
  const week = currentWeek(data)
  if (!week) return []
  
  const seenKeys = new Set<string>()
  const result: WeekItem[] = []
  
  for (const meal of weekMeals(data)) {
    for (const ingredient of meal.ingredients) {
      const key = ingredientKey(ingredient.name)
      
      if (!seenKeys.has(key)) {
        seenKeys.add(key)
        result.push({
          key,
          name: ingredient.name,
          date: week.bestBefore[key] ?? '',
        })
      }
    }
  }
  
  return result
}

export function knownShops(data: MenuData): string[] {
  const shops = new Set<string>()
  const seenLower = new Set<string>()
  
  for (const meal of liveMeals(data)) {
    for (const ingredient of meal.ingredients) {
      if (ingredient.shop !== '') {
        const lower = ingredient.shop.toLowerCase()
        if (!seenLower.has(lower)) {
          seenLower.add(lower)
          shops.add(ingredient.shop)
        }
      }
    }
  }
  
  return Array.from(shops).sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1)
}

export function ingredientFacts(ingredient: Pick<Ingredient, 'amount' | 'shop' | 'aisle'>): string {
  const parts: string[] = []
  
  if (ingredient.amount !== '') {
    parts.push(ingredient.amount)
  }
  
  if (ingredient.shop !== '') {
    parts.push(ingredient.shop)
  } else {
    parts.push('Any shop')
  }
  
  parts.push(AISLE_LABELS[ingredient.aisle])
  
  return parts.join(' · ')
}
