# menu types.ts

**File:** `src/menu/types.ts`
**Tests:** `tests/menu-types.test.ts`, `tests/menu-types-inactive.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/dates.ts`, `src/shared/savedPages.ts`

## Purpose
The shapes of the Menu planner's saved data: the meals, each with its ingredients, and this week's plan,
kept as two flat lists so each record merges on its own across devices.

## Interface
```ts
import type { Rec } from '../shared/records.ts'
import type { DateString } from '../shared/dates.ts'
import type { SavedPage } from '../shared/savedPages.ts'

/** A calendar day written YYYY-MM-DD, declared once in `src/shared/dates.ts` and passed on here. */
export type { DateString }

/** Where an ingredient is found in the shop. The list is in walking order: fresh food first, frozen last. */
export type Aisle = 'veg' | 'bakery' | 'meat' | 'fish' | 'dairy' | 'pantry' | 'frozen' | 'other'

export const AISLES: Aisle[] = ['veg', 'bakery', 'meat', 'fish', 'dairy', 'pantry', 'frozen', 'other']

export const AISLE_LABELS: Record<Aisle, string> = {
  veg: 'Fruit and veg', bakery: 'Bakery', meat: 'Meat', fish: 'Fish', dairy: 'Dairy and eggs',
  pantry: 'Pantry', frozen: 'Frozen', other: 'Other',
}

export interface Ingredient {
  id: string
  name: string
  /** Free text, for example `500 g` or `2 tins`; `''` when not given. */
  amount: string
  /** The shop it is bought at, for example `ALDI`; `''` when any shop will do. */
  shop: string
  aisle: Aisle
}

export interface Meal extends Rec {
  name: string
  ingredients: Ingredient[]
  /** How to make it, in plain words; lines are separated by `\n`. Left out when not written. Files written outside the app already use this field. */
  recipe?: string
  /** How many people it feeds, a whole number from 1. Left out when not given. */
  serves?: number
  /** About how many minutes it takes to make, a whole number from 1. Left out when not given. */
  minutes?: number
  /** Short labels such as `vegetarian` or `quick`, in the order written. Left out when not given. */
  tags?: string[]
  /** True for a favourite meal, shown first in the meal list and when picking the week. Left out when it is not one. */
  favourite?: boolean
  /** True for a meal kept but not in use: left out of picking the week and of Gemini's meal ideas until it is made active again. Left out when the meal is active. */
  inactive?: boolean
}

export interface Week extends Rec {
  /** The day the first meal is eaten. */
  start: DateString
  /** The picked meals' ids in eating order: the first is eaten on `start`, the next the day after. At most seven. */
  mealIds: string[]
  /** Best-before dates, keyed by `ingredientKey(name)` from `match.ts`. */
  bestBefore: Record<string, DateString>
  /** True once the order was changed by hand; recording dates then leaves the order alone. */
  byHand: boolean
  /** Shopping list items already at home, by `ingredientKey(name)`; they leave this week's list. Left out when none. */
  have?: string[]
  /** The ids of the extra items on this week's list, in the order added. Left out when none. */
  extras?: string[]
}

/** Something bought that is not in any meal, such as milk or toilet paper, kept so it is quick to add to a week's list. */
export interface Extra extends Rec {
  name: string
  /** The shop it is bought at; `''` when any shop will do. */
  shop: string
  aisle: Aisle
}

/** A shop on the household's list, such as `ALDI`. `order` places it: lowest first. */
export interface Shop extends Rec {
  name: string
  order: number
}

export interface MenuData {
  version: 1
  meals: Meal[]
  /** Holds at most one live week, whose id is `WEEK_ID`. */
  weeks: Week[]
  /** The household's food preferences: at most one live record, whose id is `PREFS_ID`. Missing in files saved before preferences existed. */
  prefs?: Prefs[]
  /** The household's preferences in their own words, sent to Gemini: at most one live record, whose id is `PREFS_ID`, with its own change time. Missing in files saved before it existed. */
  likes?: Likes[]
  /** The saved extra items. Missing in files saved before extra items existed. */
  extras?: Extra[]
  /** The household's shops, in the order they set. Missing until the list is first changed; the shops the meals use stand in until then. */
  shops?: Shop[]
  /** Web pages Gemini built that were kept, from `../shared/savedPages.ts`. Missing in files saved before pages could be kept. */
  pages?: SavedPage[]
}

/** How involved recipes may be. */
export type RecipeLevel = 'simple' | 'normal' | 'advanced'

export const RECIPE_LEVELS: RecipeLevel[] = ['simple', 'normal', 'advanced']

export const RECIPE_LEVEL_LABELS: Record<RecipeLevel, string> = {
  simple: 'Simple: few ingredients and steps', normal: 'Normal: everyday home cooking', advanced: 'Advanced: more ingredients and techniques',
}

/** What the household eats: foods to avoid, allergies, and how involved recipes may be. Lists are in the order written. */
export interface Prefs extends Rec {
  avoid: string[]
  allergies: string[]
  level: RecipeLevel
}

/** What the household prefers, in their own words, such as "low carb; one protein and 3 veg". */
export interface Likes extends Rec {
  text: string
}

export const PREFS_ID = 'household'
export const WEEK_ID = 'this-week'
export const WEEK_SIZE = 7

/** An error whose message is shown to the user as it is. */
export class MenuError extends Error {}

export function emptyMenu(): MenuData
```

## Rules
- **empty**: `emptyMenu()` gives `{ version: 1, meals: [], weeks: [] }`, a new object each call.
- **error**: `MenuError` extends `Error`; `new MenuError('x').message` is `'x'` and it is `instanceof Error`.
- **aisles**: `AISLES`, `AISLE_LABELS`, `WEEK_ID` and `WEEK_SIZE` are exactly as in the Interface.
- **prefs**: `RECIPE_LEVELS`, `RECIPE_LEVEL_LABELS` and `PREFS_ID` are exactly as in the Interface; `emptyMenu()` has no `prefs`, no `extras` and no `pages` (#274 (Menu planner: food preferences, allergies and recipe level, passed to Gemini)).
- **likes**: `Likes` is exactly as in the Interface, and `emptyMenu()` has no `likes`.
- **favourite**: `Meal` has the optional `favourite` exactly as in the Interface ("Menu planner: favourite meals").
- **shops**: `Shop extends Rec` has `name` and `order` (lowest first); `MenuData.shops?: Shop[]` is the household's list of shops, missing until it is first changed ("Menu planner: shop drop-down that suggests as you type, with an editable shop list").
- **inactive**: `Meal` has the optional `inactive?: boolean` exactly as in the Interface, placed after `favourite`; a meal made without it has no `inactive` key ("Menu planner: bulk delete and deactivate meals").

## Out of scope
Any logic beyond `emptyMenu`. Which meals count as active (`active.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  favourite?: boolean
}
=======
  favourite?: boolean
  /** True for a meal kept but not in use: left out of picking the week and of Gemini's meal ideas until it is made active again. Left out when the meal is active. */
  inactive?: boolean
}
>>>>>>> REPLACE
```
