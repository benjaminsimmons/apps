# menu views.ts

**File:** `src/menu/views.ts`
**Tests:** `tests/menu-views.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/dates.ts`, `src/menu/types.ts`, `src/menu/match.ts`, `src/menu/order.ts`, `src/menu/week.ts`

## Purpose
What the screens show, worked out from the data: the meals in order, the week day by day with each meal's
best-before date, the week's ingredients with their dates, the shops already used, and one line about an ingredient.

## Interface
```ts
import type { DateString, Ingredient, Meal, MenuData } from './types.ts'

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

export function liveMeals(data: MenuData): Meal[]
export function favouritesFirst(meals: Meal[]): Meal[]
export function planDays(data: MenuData): PlanDay[]
export function weekItems(data: MenuData): WeekItem[]
export function knownShops(data: MenuData): string[]
export function ingredientFacts(ingredient: Pick<Ingredient, 'amount' | 'shop' | 'aisle'>): string
```

## Rules
- **imports**: `AISLE_LABELS` from `./types.ts` (a value import), `live` from `../shared/records.ts`, `addDays` and `dayLabel` from `../shared/dates.ts` (`dayLabel` gives `'Mon 4 Jan'` for `'2027-01-04'`), `ingredientKey` from `./match.ts`, `mealUseBy` from `./order.ts`, `currentWeek` and `weekMeals` from `./week.ts`.
- **live-meals**: `liveMeals(data)` gives the meals that are not deleted, sorted by their lower-case name.
- **favourites-first**: `favouritesFirst(meals)` gives the same meals with the ones whose `favourite` is true first, each group keeping its order ("Menu planner: favourite meals").
- **plan-days**: `planDays(data)` gives one `PlanDay` per meal of `weekMeals(data)`, in that order: the meal at position `i` is eaten on `addDays(week.start, i)`, with `label` `dayLabel(date)`, `useBy` `mealUseBy(meal, week.bestBefore)`, and `late` true only when `useBy` is not null and is before `date` (dates compare as strings). It is `[]` when there is no current week.
- **week-items**: `weekItems(data)` gives one `WeekItem` per different `ingredientKey(name)` among the ingredients of `weekMeals(data)`, in the order first met (meal by meal, each meal's ingredients in order), with the first name met and `date` `week.bestBefore[key] ?? ''`. It is `[]` when there is no current week.
- **shops**: `knownShops(data)` gives every shop name that is not `''` among the ingredients of the live meals, each once comparing in lower case (the first spelling met is kept), sorted by lower-case name. It is for the Shop box's suggestions.
- **facts**: `ingredientFacts(i)` is the amount, the shop (or `Any shop` when it is `''`) and `AISLE_LABELS[i.aisle]`, leaving out a blank amount, joined with ` · `. Example: `{ amount: '500 g', shop: 'ALDI', aisle: 'meat' }` gives `'500 g · ALDI · Meat'`; `{ amount: '', shop: '', aisle: 'veg' }` gives `'Any shop · Fruit and veg'`.

## Shape
The whole file, exactly. It uses the shared `dayOfWeek` (`src/shared/dates.ts`) and `byName` (`src/shared/records.ts`) instead of writing them again:
```ts
import type { DateString, Ingredient, Meal, MenuData } from './types.ts'
import { AISLE_LABELS } from './types.ts'
import { byName, live } from '../shared/records.ts'
import { addDays, dayLabel } from '../shared/dates.ts'
import { ingredientKey } from './match.ts'
import { mealUseBy } from './order.ts'
import { currentWeek, weekMeals } from './week.ts'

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

export function planDays(data: MenuData): PlanDay[] {
  const week = currentWeek(data)
  if (!week) return []
  
  return weekMeals(data).map((meal, i) => {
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

export function weekItems(data: MenuData): WeekItem[] {
  const week = currentWeek(data)
  if (!week) return []
  
  const seenKeys = new Set<string>()
  const items: WeekItem[] = []
  
  for (const meal of weekMeals(data)) {
    for (const ingredient of meal.ingredients) {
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
```

## Out of scope
Changing data, the shopping list (`shopping.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  return live(data.meals).slice().sort(byName)
}
=======
  return live(data.meals).slice().sort(byName)
}

/** The same meals with the favourites first, each group keeping its order. */
export function favouritesFirst(meals: Meal[]): Meal[] {
  return [...meals.filter((m) => m.favourite === true), ...meals.filter((m) => m.favourite !== true)]
}
>>>>>>> REPLACE
```
