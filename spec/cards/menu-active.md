# menu active.ts

**File:** `src/menu/active.ts`
**Tests:** `tests/menu-active.test.ts`
**Depends on:** `src/menu/types.ts`

## Purpose
Which meals are in use: a meal is active unless it was made inactive, and the meal list can show the active meals,
the inactive ones or all of them ("Menu planner: bulk delete and deactivate meals"). Pure logic, no screen.

## Interface
```ts
import type { Meal } from './types.ts'

/** Which meals the meal list shows. */
export type MealShow = 'active' | 'inactive' | 'all'

export const MEAL_SHOWS: MealShow[] = ['active', 'inactive', 'all']

export const MEAL_SHOW_LABELS: Record<MealShow, string> = {
  active: 'Active meals', inactive: 'Inactive meals', all: 'All meals',
}

export function isActive(meal: Meal): boolean
export function showMeals(meals: Meal[], show: MealShow): Meal[]
```

## Rules
- **imports**: the file's only import is `import type { Meal } from './types.ts'`.
- **labels**: `MEAL_SHOWS` and `MEAL_SHOW_LABELS` are exactly as in the Interface.
- **is-active**: `isActive(meal)` is `meal.inactive !== true`, so a meal without the key, or with `inactive: false`, is active.
- **show**: `showMeals(meals, show)` gives a new array, in the order given: the active meals for `'active'`, the others for `'inactive'`, and every meal for `'all'`. It never changes `meals`. Example: with `fish` inactive, `showMeals([spag, fish, pizza], 'inactive')` gives `[fish]`.

## Out of scope
Deleted meals (callers pass live meals), changing a meal (`manyMeals.ts`), the Show box (`MealsView.tsx`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
