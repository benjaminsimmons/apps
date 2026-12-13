# menu send.ts

**File:** `src/menu/send.ts`
**Tests:** `tests/menu-send.test.ts`
**Depends on:** `src/menu/types.ts`

## Purpose
Makes the file someone sends when they share some of their meals: an ordinary Menu planner file holding only the meals
they ticked, so it fits the published schema and the person receiving it reads it with the usual checks
(#316 (Apps: send items to someone, and let them choose which to import)).

## Interface
```ts
import type { MenuData } from './types.ts'

export function sendData(data: MenuData, mealIds: string[]): MenuData

/** The file's name, such as `3 meals from Ben.json`. */
export function sendName(count: number, from: string): string
```

## Rules
- **send-meals**: `sendData` gives `{ version: 1, meals, weeks: [] }`, where `meals` are the live meals of `data` (not `deleted: true`) whose id is in `mealIds`, in the order of `data.meals`, each copied whole (ingredients, recipe and every other field). Ids not found, and deleted meals, are left out. There is no `prefs` key, since preferences are personal.
- **send-name**: `sendName(1, 'Ben')` is `1 meal from Ben.json`; `sendName(3, 'Ben')` is `3 meals from Ben.json`. When `from.trim()` is empty it is `1 meal.json` or `3 meals.json`.

## Shape
```ts
export function sendData(data: MenuData, mealIds: string[]): MenuData {
  const meals = data.meals.filter((m) => m.deleted !== true && mealIds.includes(m.id))
  return { version: 1, meals, weeks: [] }
}
```
Filter `data.meals` (so the list order is kept and deleted meals drop out); never map over `mealIds`.

## Out of scope
Choosing the meals, sending the file, reading a received file (the app's usual `parseJson` does that).
