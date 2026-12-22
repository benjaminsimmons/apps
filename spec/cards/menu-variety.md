# menu variety.ts

**File:** `src/menu/variety.ts`
**Tests:** `tests/menu-variety.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/dates.ts`, `src/menu/types.ts`, `src/menu/week.ts`

## Purpose
Picks a varied week from the meal list with code alone, no Gemini ("Menu planner: pick a varied week from the meal
list"): it fills the week's empty places, mixing the main proteins, keeping about two nights vegetarian and leaning
on favourites. The meals already ticked stay, and every pick can still be unticked by hand. Pure logic, no screen.

## Interface
```ts
export const ALL_PICKED = 'Every meal is picked already. Add more meals first.'
export const VEGETARIAN_NIGHTS = 2

export function proteinOf(meal: Meal): string | null
export function isVegetarian(meal: Meal): boolean
export function pickVaried(meals: Meal[], picked: string[]): string[]
export function fillWeek(data: MenuData, now: Date): MenuData
export function mixLine(meals: Meal[]): string
```

## Rules
- **imports**: only `live, touch` from `../shared/records.ts`, `todayString` from `../shared/dates.ts`, `MenuError, WEEK_ID, WEEK_SIZE` from `./types.ts` and `WEEK_FULL, currentWeek` from `./week.ts`, plus types.
- **protein**: `proteinOf` gives the first of these whose words appear in an ingredient's name, ingredients in order, as whole words with an optional plural `s`, case ignored: `chicken` (chicken); `beef` (beef, steak, brisket); `pork` (pork, bacon, ham, prosciutto, chorizo); `lamb` (lamb); `turkey` (turkey); `fish` (fish, salmon, tuna, cod, barramundi, snapper, trout, basa, hake); `seafood` (prawn, shrimp, squid, calamari, mussel, scallop). Failing that, `fish` when an ingredient is in the fish aisle, `meat` when one is in the meat aisle, then the same words in the meal's name; else null. `Hamburger buns` names no protein.
- **vegetarian**: `isVegetarian` is true when a tag is `vegetarian` or `vegan` (case and spaces ignored), or when the meal has ingredients and `proteinOf` is null. A meal with no ingredients and no such tag is not vegetarian.
- **varied**: `pickVaried` gives the ids to add, in the order chosen, until the live meals picked plus those added make `WEEK_SIZE` or no live unpicked meal is left. Each meal is in one group: `vegetarian`, else its protein, else `other`. At each step it takes the lowest cost among the live meals not yet picked, counting the groups of the picked meals and those chosen so far: a vegetarian meal costs -3 while fewer than `VEGETARIAN_NIGHTS` are counted, else 10 × (count − 1); a protein costs 10 × its count; `other` costs 2 × its count; a favourite costs 1 less. A tie goes to the meal earlier in the list. Ids in `picked` that are not live meals are ignored.
- **varied-order**: the same meals always give the same choice.
- **fill**: `fillWeek` adds `pickVaried(data.meals, week.mealIds)` to the end of the week's `mealIds`, stamping the week with `touch`; with no week it makes one (id `WEEK_ID`, `start` `todayString(now)`, no best-before dates, `byHand` false, `updatedAt` now). Never changes `data`.
- **fill-refused**: a full week throws `MenuError(WEEK_FULL)`; nothing left to add throws `MenuError(ALL_PICKED)`.
- **mix**: `mixLine` counts the meals' groups in the order first met: `Main proteins: chicken 1, vegetarian 2, other 1.`; `''` for no meals.

## Out of scope
The button and its wording (`PickView`), the action (`actions.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { live, touch } from '../shared/records.ts'
import { todayString } from '../shared/dates.ts'
import { MenuError, WEEK_ID, WEEK_SIZE } from './types.ts'
import { WEEK_FULL, currentWeek } from './week.ts'
import type { Meal, MenuData, Week } from './types.ts'

export const ALL_PICKED = 'Every meal is picked already. Add more meals first.'

/** How many vegetarian nights a varied week aims for, when there are vegetarian meals. */
export const VEGETARIAN_NIGHTS = 2

/** Main proteins and the words that name them, matched as whole words (a plural `s` allowed) in ingredient and meal names. */
const PROTEINS: [string, string[]][] = [
  ['chicken', ['chicken']],
  ['beef', ['beef', 'steak', 'brisket']],
  ['pork', ['pork', 'bacon', 'ham', 'prosciutto', 'chorizo']],
  ['lamb', ['lamb']],
  ['turkey', ['turkey']],
  ['fish', ['fish', 'salmon', 'tuna', 'cod', 'barramundi', 'snapper', 'trout', 'basa', 'hake']],
  ['seafood', ['prawn', 'shrimp', 'squid', 'calamari', 'mussel', 'scallop']],
]

const PATTERNS: [string, RegExp][] = PROTEINS.map(([label, words]) => [label, new RegExp('\\b(' + words.join('|') + ')s?\\b', 'i')])

function proteinIn(text: string): string | null {
  const found = PATTERNS.find(([, pattern]) => pattern.test(text))
  return found ? found[0] : null
}

/** The meal's main protein: the first ingredient that names one, else an ingredient from the meat or fish aisle, else the meal's name; null when none. */
export function proteinOf(meal: Meal): string | null {
  for (const i of meal.ingredients) {
    const p = proteinIn(i.name)
    if (p !== null) return p
  }
  if (meal.ingredients.some((i) => i.aisle === 'fish')) return 'fish'
  if (meal.ingredients.some((i) => i.aisle === 'meat')) return 'meat'
  return proteinIn(meal.name)
}

/** True when the meal is tagged vegetarian or vegan, or has ingredients and none of them is meat or fish. */
export function isVegetarian(meal: Meal): boolean {
  if ((meal.tags ?? []).some((t) => /^(vegetarian|vegan)$/i.test(t.trim()))) return true
  return meal.ingredients.length > 0 && proteinOf(meal) === null
}

/** The group a meal counts in for variety: `vegetarian`, its main protein, or `other`. */
function groupOf(meal: Meal): string {
  if (isVegetarian(meal)) return 'vegetarian'
  return proteinOf(meal) ?? 'other'
}

/** How poorly the meal fits beside the meals counted so far: lower is better. */
function cost(meal: Meal, counts: Map<string, number>): number {
  const group = groupOf(meal)
  const n = counts.get(group) ?? 0
  let score: number
  if (group === 'vegetarian') score = n < VEGETARIAN_NIGHTS ? -3 : 10 * (n - 1)
  else if (group === 'other') score = 2 * n
  else score = 10 * n
  return meal.favourite === true ? score - 1 : score
}

/**
 * The ids of the meals to add so the week has `WEEK_SIZE`, chosen one at a time from the live meals not yet picked:
 * about `VEGETARIAN_NIGHTS` vegetarian nights, a main protein repeated only when nothing else is left, favourites first
 * on a tie, then the list's own order. The same meals always give the same choice.
 */
export function pickVaried(meals: Meal[], picked: string[]): string[] {
  const counts = new Map<string, number>()
  const count = (m: Meal) => counts.set(groupOf(m), (counts.get(groupOf(m)) ?? 0) + 1)
  const all = live(meals)
  all.filter((m) => picked.includes(m.id)).forEach(count)
  const left = all.filter((m) => !picked.includes(m.id))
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

/** Fills the week's empty places with a varied choice (`pickVaried`), keeping the meals already picked; starts a week from today when there is none. */
export function fillWeek(data: MenuData, now: Date): MenuData {
  const week = currentWeek(data)
  const picked = week ? week.mealIds : []
  if (picked.length >= WEEK_SIZE) throw new MenuError(WEEK_FULL)
  const add = pickVaried(data.meals, picked)
  if (add.length === 0) throw new MenuError(ALL_PICKED)
  const next: Week = week
    ? touch({ ...week, mealIds: [...picked, ...add] }, now)
    : { id: WEEK_ID, start: todayString(now), mealIds: add, bestBefore: {}, byHand: false, updatedAt: now.toISOString() }
  return { ...data, weeks: week ? data.weeks.map((w) => (w === week ? next : w)) : [...data.weeks, next] }
}

/** One line counting the meals' groups in the order first met, such as `Main proteins: chicken 2, vegetarian 2.`; `''` for no meals. */
export function mixLine(meals: Meal[]): string {
  if (meals.length === 0) return ''
  const counts = new Map<string, number>()
  for (const m of meals) counts.set(groupOf(m), (counts.get(groupOf(m)) ?? 0) + 1)
  return 'Main proteins: ' + Array.from(counts, ([group, n]) => group + ' ' + n).join(', ') + '.'
}
```
