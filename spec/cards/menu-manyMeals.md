# menu manyMeals.ts

**File:** `src/menu/manyMeals.ts`
**Tests:** `tests/menu-manyMeals.test.ts`
**Depends on:** `src/shared/records.ts`, `src/menu/types.ts`, `src/menu/meals.ts`, `src/menu/week.ts`, `src/menu/active.ts`

## Purpose
Changes to several ticked meals at once, each made as one change: deleting them, or making them inactive or active
again ("Menu planner: bulk delete and deactivate meals"). Every function takes the data and returns new data; it
never changes what it was given. A mistake throws a `MenuError` whose message is shown to the user.

## Interface
```ts
import type { MenuData } from './types.ts'

export const NONE_TICKED = 'Tick at least one meal first.'

export function deleteMeals(data: MenuData, ids: string[], now: Date): MenuData
export function setActive(data: MenuData, ids: string[], active: boolean, now: Date): MenuData
```

## Rules
- **imports**: the file's value imports are exactly these lines, in this order, plus at most one `import type { … } from './types.ts'` line naming only types it uses (from `Meal`, `MenuData`):
  ```ts
  import { touch } from '../shared/records.ts'
  import { MenuError } from './types.ts'
  import { NO_MEAL, deleteMeal } from './meals.ts'
  import { currentWeek } from './week.ts'
  import { isActive } from './active.ts'
  ```
- **none-ticked**: both functions throw `new MenuError(NONE_TICKED)` when `ids` is empty, checked first.
- **check-all**: an id given twice counts once. Every id must be a live meal (in `data.meals` and not `deleted: true`); otherwise both functions throw `new MenuError(NO_MEAL)`, checked before anything changes.
- **delete-many**: `deleteMeals` runs `deleteMeal(d, id, now)` from `./meals.ts` for each id in turn, so each meal is marked `deleted: true` and touched, and the live week loses their ids. Example: with the week `['spag', 'stirfry', 'salad', 'fish']`, `deleteMeals(data, ['spag', 'pizza', 'spag'], now)` deletes Spaghetti and Pizza and leaves the week `['stirfry', 'salad', 'fish']`.
- **set-inactive**: `setActive(data, ids, false, now)` sets `inactive: true` on each listed meal that is active and touches it with `touch(meal, now)`; a listed meal that is inactive already is left as it is (the same object). When the live week (`currentWeek(data)`) holds any meal made inactive, those ids are taken out of its `mealIds` and the week is touched once; otherwise `weeks` is the same array as before.
- **set-active**: `setActive(data, ids, true, now)` removes the `inactive` key (never writes `inactive: false`) from each listed meal that is inactive and touches it; listed meals that are active already are left as they are, and the weeks are never changed.
- **unchanged**: when no meal changes (every listed meal is already as asked), `setActive` gives back `data` itself.
- **by-id**: meals are changed with `data.meals.map(...)` by id, so every other meal keeps its object and its place.

## Shape
```ts
/** The ids once each, after checking each is a live meal. */
function checked(data: MenuData, ids: string[]): string[] {
  if (ids.length === 0) throw new MenuError(NONE_TICKED)
  const once = ids.filter((id, i) => ids.indexOf(id) === i)
  for (const id of once) {
    if (!data.meals.some((m) => m.id === id && m.deleted !== true)) throw new MenuError(NO_MEAL)
  }
  return once
}
```

## Out of scope
Deleting or changing one meal (`meals.ts`), the screen (`MealSelect.tsx`), filtering the list (`active.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { touch } from '../shared/records.ts'
import { MenuError } from './types.ts'
import { NO_MEAL, deleteMeal } from './meals.ts'
import { currentWeek } from './week.ts'
import { isActive } from './active.ts'
import type { Meal, MenuData } from './types.ts'

export const NONE_TICKED = 'Tick at least one meal first.'

/** The ids once each, after checking each is a live meal. */
function checked(data: MenuData, ids: string[]): string[] {
  if (ids.length === 0) throw new MenuError(NONE_TICKED)
  const once = ids.filter((id, i) => ids.indexOf(id) === i)
  for (const id of once) {
    if (!data.meals.some((m) => m.id === id && m.deleted !== true)) throw new MenuError(NO_MEAL)
  }
  return once
}

/** Deletes every ticked meal as one change, taking them out of this week. */
export function deleteMeals(data: MenuData, ids: string[], now: Date): MenuData {
  let next = data
  for (const id of checked(data, ids)) next = deleteMeal(next, id, now)
  return next
}

/** Makes every ticked meal active (true) or inactive (false) as one change; making them inactive takes them out of this week. */
export function setActive(data: MenuData, ids: string[], active: boolean, now: Date): MenuData {
  const once = checked(data, ids)
  const changed: string[] = []
  const meals = data.meals.map((m): Meal => {
    if (!once.includes(m.id) || isActive(m) === active) return m
    changed.push(m.id)
    if (!active) return touch({ ...m, inactive: true }, now)
    const back = { ...m }
    delete back.inactive
    return touch(back, now)
  })
  if (changed.length === 0) return data
  const week = currentWeek(data)
  if (active || week === null ||!week.mealIds.some((id) => changed.includes(id))) return { ...data, meals }
  const next = touch({ ...week, mealIds: week.mealIds.filter((id) => !changed.includes(id)) }, now)
  return { ...data, meals, weeks: data.weeks.map((w) => (w === week ? next : w)) }
}
```
