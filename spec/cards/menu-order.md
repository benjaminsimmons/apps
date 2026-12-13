# menu order.ts

**File:** `src/menu/order.ts`
**Tests:** `tests/menu-order.test.ts`
**Depends on:** `src/menu/types.ts`, `src/menu/match.ts`

## Purpose
Puts the week's meals in eating order so food is eaten before its best-before date: the meal holding the food
that goes off soonest is eaten first, and meals whose food goes off on the same day sit next to each other.

## Interface
```ts
import type { DateString, Meal } from './types.ts'

export function mealUseBy(meal: Meal, bestBefore: Record<string, DateString>): DateString | null
export function orderByBestBefore(meals: Meal[], ids: string[], bestBefore: Record<string, DateString>): string[]
```

## Rules
- **use-by**: `mealUseBy(meal, bestBefore)` is the earliest of `bestBefore[ingredientKey(ingredient.name)]` over the meal's ingredients, ignoring ingredients with no date there (dates compare as strings); `null` when none of them has a date. A meal with chicken thighs on `2027-01-05` and cos lettuce on `2027-01-07` gives `'2027-01-05'`.
- **order**: `orderByBestBefore(meals, ids, bestBefore)` gives the same ids in a new order: first the ids whose meal has a use-by date, earliest first; then the ids whose meal has no date. Ids with no meal in `meals` count as having no date.
- **stable**: ids with the same use-by date, and the ids with no date, keep the order they had in `ids`. Sort a copy with `Array.prototype.sort` and a compare function that returns 0 for equal dates (it keeps equal items in order), never by hand.
- **same-ids**: the result has exactly the ids it was given, each once; `ids` itself is not changed.

## Shape
```ts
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
```

## Out of scope
Saving the order (`week.ts`), the dates of each day (`views.ts`).
