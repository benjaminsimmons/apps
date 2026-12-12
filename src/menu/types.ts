import type { Rec } from '../shared/records.ts'
import type { DateString } from '../shared/dates.ts'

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
}

export interface MenuData {
  version: 1
  meals: Meal[]
  /** Holds at most one live week, whose id is `WEEK_ID`. */
  weeks: Week[]
}

export const WEEK_ID = 'this-week'
export const WEEK_SIZE = 7

/** An error whose message is shown to the user as it is. */
export class MenuError extends Error {}

export function emptyMenu(): MenuData {
  return { version: 1, meals: [], weeks: [] }
}
