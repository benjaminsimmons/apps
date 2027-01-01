import type { DateString, Ingredient, Meal, MenuData, Slot } from './types.ts'
import { AISLE_LABELS } from './types.ts'
import { byName, live } from '../shared/records.ts'
import { addDays, dayLabel } from '../shared/dates.ts'
import { ingredientKey } from './match.ts'
import { checksDate } from './goesOff.ts'
import { mealUseBy } from './order.ts'
import { currentWeek } from './currentWeek.ts'
import { daysShown, slotDays, weekMeals } from './week.ts'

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
  return live(data.meals).slice().sort(byName)
}

/** The same meals with the favourites first, each group keeping its order. */
export function favouritesFirst(meals: Meal[]): Meal[] {
  return [...meals.filter((m) => m.favourite === true), ...meals.filter((m) => m.favourite !== true)]
}

/** The days of one meal of the day, null for a free one. The days after the last meal show once all its meals are picked. */
export function planDays(data: MenuData, slot: Slot = 'dinner'): (PlanDay | null)[] {
  const week = currentWeek(data)
  if (!week) return []
  
  const meals = slotDays(data, slot)
  return Array.from({ length: daysShown(data, slot) }, (_, i) => {
    const meal = meals[i] ?? null
    if (meal === null) return null
    const date = addDays(week.start, i)
    const useBy = mealUseBy(meal, week.bestBefore)
    const late = useBy !== null && useBy < date
    
    return {
      date,
      label: dayLabel(date),
      meal,
      useBy,
      late
    }
  })
}

/** This week's food whose best-before date is asked for, once each. */
export function weekItems(data: MenuData): WeekItem[] {
  const week = currentWeek(data)
  if (!week) return []
  
  const seenKeys = new Set<string>()
  const items: WeekItem[] = []
  
  for (const meal of weekMeals(data)) {
    for (const ingredient of meal.ingredients.filter(checksDate)) {
      const key = ingredientKey(ingredient.name)
      if (!seenKeys.has(key)) {
        seenKeys.add(key)
        items.push({
          key,
          name: ingredient.name,
          date: week.bestBefore[key] ?? ''
        })
      }
    }
  }
  
  return items
}

/** The ingredient of that name already in a live meal, from the meal changed last. */
export function knownIngredient(data: MenuData, name: string): Ingredient | undefined {
  const key = ingredientKey(name)
  const latest = live(data.meals).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
  return latest.flatMap((m) => m.ingredients).find((i) => ingredientKey(i.name) === key)
}

export function knownShops(data: MenuData): string[] {
  const shops = new Set<string>()
  const seenShops = new Set<string>()
  
  for (const meal of liveMeals(data)) {
    for (const ingredient of meal.ingredients) {
      if (ingredient.shop !== '') {
        const lower = ingredient.shop.toLowerCase()
        if (!seenShops.has(lower)) {
          seenShops.add(lower)
          shops.add(ingredient.shop)
        }
      }
    }
  }
  
  return Array.from(shops).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
}

export function ingredientFacts(ingredient: Pick<Ingredient, 'amount' | 'shop' | 'aisle'>): string {
  const parts: string[] = []
  
  if (ingredient.amount !== '') {
    parts.push(ingredient.amount)
  }
  
  parts.push(ingredient.shop || 'Any shop')
  parts.push(AISLE_LABELS[ingredient.aisle])
  
  return parts.join(' · ')
}
