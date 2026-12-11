# menu week.ts

**File:** `src/menu/week.ts`
**Tests:** `tests/menu-week.test.ts`
**Depends on:** `src/shared/records.ts`, `src/planner/dates.ts`, `src/menu/types.ts`, `src/menu/meals.ts`, `src/menu/order.ts`

## Purpose
This week's plan: picking up to seven meals, starting a new week, recording best-before dates, putting the meals
in eating order by those dates, and moving a meal earlier or later by hand. Every function takes the data and
returns new data; a mistake throws a `MenuError` whose message is shown to the user.

## Interface
```ts
import type { DateString, Meal, MenuData, Week } from './types.ts'

export const NO_WEEK = "Pick this week's meals first."
export const WEEK_FULL = 'Seven meals are picked already. Untick one first.'
export const WEEK_DATE = 'Pick the first day of the week.'
export const DATE_BAD = 'Enter the best-before date as a day, month and year.'

/** One best-before date to record. `key` is an ingredient key; `date` `''` removes the date. */
export interface DateEntry {
  key: string
  date: DateString
}

export function currentWeek(data: MenuData): Week | null
export function weekMeals(data: MenuData): Meal[]
export function startWeek(data: MenuData, start: DateString, now: Date): MenuData
export function togglePick(data: MenuData, mealId: string, now: Date): MenuData
export function moveMeal(data: MenuData, mealId: string, step: -1 | 1, now: Date): MenuData
export function recordDates(data: MenuData, entries: DateEntry[], now: Date): MenuData
export function sortWeek(data: MenuData, now: Date): MenuData
```

## Rules
- **imports**: the file's value imports are exactly these lines (types come from `./types.ts` in one `import type` line):
  ```ts
  import { live, touch } from '../shared/records.ts'
  import { isValidDate, todayString } from '../planner/dates.ts'
  import { MenuError, WEEK_ID, WEEK_SIZE } from './types.ts'
  import { NO_MEAL } from './meals.ts'
  import { orderByBestBefore } from './order.ts'
  ```
- **current**: `currentWeek(data)` is the week in `data.weeks` whose id is `WEEK_ID` and whose `deleted` is not true, or `null`.
- **week-meals**: `weekMeals(data)` is, for each id in the current week's `mealIds` in order, the live meal with that id; ids with no live meal are skipped. It is `[]` when there is no current week.
- **replace-week**: every function that changes the week writes it back with `data.weeks.map((w) => w.id === WEEK_ID ? changed : w)`, the changed week touched with `touch(week, now)`; only `startWeek` and `togglePick` (when there is no week yet) add a week.
- **start**: `startWeek(data, start, now)` throws `MenuError(WEEK_DATE)` unless `isValidDate(start)`. Otherwise the week becomes `{ id: WEEK_ID, start, mealIds: [], bestBefore: {}, byHand: false, updatedAt: now.toISOString() }`: it replaces any week with id `WEEK_ID` (deleted or not), or is appended when there is none.
- **toggle**: `togglePick(data, mealId, now)` throws `MenuError(NO_MEAL)` when there is no live meal with that id. With no current week it adds `{ id: WEEK_ID, start: todayString(now), mealIds: [mealId], bestBefore: {}, byHand: false, updatedAt: now.toISOString() }` (replacing a deleted one). When `mealIds` holds the id, it is taken out. Otherwise, when `mealIds` already holds `WEEK_SIZE` ids it throws `MenuError(WEEK_FULL)`; else the id is added at the end. Picking never re-sorts.
- **move**: `moveMeal(data, mealId, step, now)` throws `MenuError(NO_WEEK)` with no current week and `MenuError(NO_MEAL)` when `mealIds` does not hold the id. It swaps the id with its neighbour at `index + step` and sets `byHand: true`. When there is no neighbour (the first moved earlier, the last moved later) it gives `data` unchanged.
- **record**: `recordDates(data, entries, now)` throws `MenuError(NO_WEEK)` with no current week, and `MenuError(DATE_BAD)` when any entry's date is neither `''` nor a valid date, checked for every entry before anything changes. It makes a new `bestBefore` object from the old one: an entry with a date sets `bestBefore[entry.key]`, an entry with `''` deletes that key. Later entries win.
- **record-sorts**: when the week's `byHand` is false, `recordDates` also sets `mealIds` to `orderByBestBefore(live(data.meals), mealIds, newBestBefore)`. When `byHand` is true the order is left alone.
- **sort**: `sortWeek(data, now)` throws `MenuError(NO_WEEK)` with no current week; otherwise sets `mealIds` to `orderByBestBefore(live(data.meals), mealIds, bestBefore)` and `byHand` to false.

## Out of scope
Matching spoken items to ingredients (`match.ts`), the days and their labels (`views.ts`).
