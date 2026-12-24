# menu variety.ts

**File:** `src/menu/variety.ts`
**Tests:** `tests/menu-variety.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/dates.ts`, `src/menu/types.ts`, `src/menu/week.ts`, `src/menu/active.ts`

## Purpose
Picks a varied week from the meal list with code alone, no Gemini ("Menu planner: pick a varied week from the meal
list"): it fills the week's empty places, mixing the main proteins, keeping about two nights vegetarian and leaning
on favourites. The meals already ticked stay, and every pick can still be unticked by hand. Inactive meals are never
picked. Pure logic, no screen.

## Interface
```ts
import type { Meal, MenuData } from './types.ts'

export const ALL_PICKED = 'Every meal is picked already. Add more meals first.'
export const VEGETARIAN_NIGHTS = 2

export function proteinOf(meal: Meal): string | null
export function isVegetarian(meal: Meal): boolean
export function pickVaried(meals: Meal[], picked: string[]): string[]
export function fillWeek(data: MenuData, now: Date): MenuData
export function mixLine(meals: Meal[]): string
```

## Rules
- **imports**: the file's value imports are exactly these lines, in this order, plus `import type { Meal, MenuData, Week } from './types.ts'`:
  ```ts
  import { live, touch } from '../shared/records.ts'
  import { todayString } from '../shared/dates.ts'
  import { MenuError, WEEK_ID, WEEK_SIZE } from './types.ts'
  import { WEEK_FULL, currentWeek } from './week.ts'
  import { isActive } from './active.ts'
  ```
- **protein**: `proteinOf` gives the first of these whose words appear in an ingredient's name, ingredients in order, as whole words with an optional plural `s`, case ignored: `chicken` (chicken); `beef` (beef, steak, brisket); `pork` (pork, bacon, ham, prosciutto, chorizo); `lamb` (lamb); `turkey` (turkey); `fish` (fish, salmon, tuna, cod, barramundi, snapper, trout, basa, hake); `seafood` (prawn, shrimp, squid, calamari, mussel, scallop). Failing that, `fish` when an ingredient is in the fish aisle, `meat` when one is in the meat aisle, then the same words in the meal's name; else null. `Hamburger buns` names no protein.
- **vegetarian**: `isVegetarian` is true when a tag is `vegetarian` or `vegan` (case and spaces ignored), or when the meal has ingredients and `proteinOf` is null. A meal with no ingredients and no such tag is not vegetarian.
- **varied**: `pickVaried` gives the ids to add, in the order chosen, until the live meals picked plus those added make `WEEK_SIZE` or no live, active, unpicked meal is left. Each meal is in one group: `vegetarian`, else its protein, else `other`. At each step it takes the lowest cost among the live meals not yet picked that are active (`isActive` from `./active.ts`), counting the groups of the picked live meals (active or not) and those chosen so far: a vegetarian meal costs -3 while fewer than `VEGETARIAN_NIGHTS` are counted, else 10 × (count − 1); a protein costs 10 × its count; `other` costs 2 × its count; a favourite costs 1 less. A tie goes to the meal earlier in the list. Ids in `picked` that are not live meals are ignored.
- **varied-order**: the same meals always give the same choice.
- **skips-inactive**: an inactive meal is never chosen ("Menu planner: bulk delete and deactivate meals"). Example: with the twelve meals of the tests, `c1` inactive and picked, `pickVaried(meals, ['c1'])` gives `['v2', 'v3', 'b1', 'p1', 's1', 'x1']`.
- **fill**: `fillWeek` adds `pickVaried(data.meals, week.mealIds)` to the end of the week's `mealIds`, stamping the week with `touch`; with no week it makes one (id `WEEK_ID`, `start` `todayString(now)`, no best-before dates, `byHand` false, `updatedAt` now). Never changes `data`.
- **fill-refused**: a full week throws `MenuError(WEEK_FULL)`; nothing left to add throws `MenuError(ALL_PICKED)`.
- **mix**: `mixLine` counts the meals' groups in the order first met: `Main proteins: chicken 1, vegetarian 2, other 1.`; `''` for no meals.

## Shape
```ts
export function pickVaried(meals: Meal[], picked: string[]): string[] {
  const counts = new Map<string, number>()
  const count = (m: Meal) => counts.set(groupOf(m), (counts.get(groupOf(m)) ?? 0) + 1)
  const all = live(meals)
  all.filter((m) => picked.includes(m.id)).forEach(count)
  const left = all.filter((m) => !picked.includes(m.id) && isActive(m))
  const chosen: string[] = []
  while (chosen.length + picked.length < WEEK_SIZE && left.length > 0) {
    let best = 0
    for (let i = 1; i < left.length; i++) {
      if (cost(left[i], counts) < cost(left[best], counts)) best = i
    }
    const [meal] = left.splice(best, 1)
    count(meal)
    chosen.push(meal.id)
  }
  return chosen
}
```
`groupOf(meal)` is `'vegetarian'` when `isVegetarian(meal)`, else `proteinOf(meal) ?? 'other'`; `cost(meal, counts)` is the cost in the **varied** rule. Neither is exported.

## Out of scope
The button and its wording (`PickView`), the action (`actions.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { WEEK_FULL, currentWeek } from './week.ts'
import type { Meal, MenuData, Week } from './types.ts'
=======
import { WEEK_FULL, currentWeek } from './week.ts'
import { isActive } from './active.ts'
import type { Meal, MenuData, Week } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const left = all.filter((m) => !picked.includes(m.id))
=======
  const left = all.filter((m) => !picked.includes(m.id) && isActive(m))
>>>>>>> REPLACE
```
