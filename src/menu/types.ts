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
  /** Whether its best-before date is asked for, when that is not what its name and aisle say (`goesOffSoon`). Left out otherwise. */
  checkDate?: boolean
}

/** Australia's seasons, in the year's order. */
export type Season = 'summer' | 'autumn' | 'winter' | 'spring'

export const SEASONS: Season[] = ['summer', 'autumn', 'winter', 'spring']

/** The meals of the day, in the day's order. */
export type Slot = 'breakfast' | 'lunch' | 'dinner'

export const SLOTS: Slot[] = ['breakfast', 'lunch', 'dinner']

/** What one serving has in it, each from 0 to 9,999. Any not given is left out. */
export interface Nutrition {
  /** Kilocalories. */
  calories?: number
  /** Grams, as are the two below. */
  protein?: number
  carbs?: number
  fibre?: number
}

export interface Meal extends Rec {
  name: string
  ingredients: Ingredient[]
  /** How to make it, in plain words; lines are separated by `\n`. Left out when not written. Files written outside the app already use this field. */
  recipe?: string
  /** How many people it feeds, a whole number from 1. Left out when not given. */
  serves?: number
  /** How many people to cook it for, when that is not `serves`; the amounts shown and bought change to suit. Left out otherwise. */
  cookFor?: number
  /** About how many minutes it takes to make, a whole number from 1. Left out when not given. */
  minutes?: number
  /** What one serving has in it, typed in or estimated. Left out when empty. */
  nutrition?: Nutrition
  /** Short labels such as `vegetarian` or `quick`, in the order written. Left out when not given. */
  tags?: string[]
  /** True for a favourite meal, shown first in the meal list and when picking the week. Left out when it is not one. */
  favourite?: boolean
  /** True for a meal kept but not in use: left out of picking the week and of Gemini's meal ideas until it is made active again. Left out when the meal is active. */
  inactive?: boolean
  /** The seasons it suits, in the year's order. Left out when it suits all year. */
  seasons?: Season[]
  /** The meals of the day it suits, in the day's order. Left out when it suits dinner only. */
  slots?: Slot[]
}

/** The picked meals, a list for each meal of the day. */
export interface PickedLists {
  /** The picked dinners' ids in eating order: the first is eaten on `start`, the next the day after, with a meal eaten on several
   * days there once for each, and `''` for a free night between meals. */
  mealIds: string[]
  /** The picked breakfasts, as `mealIds`. Left out when none. */
  breakfastIds?: string[]
  /** The picked lunches, as `mealIds`. Left out when none. */
  lunchIds?: string[]
}

/** A week's meals kept under a name, to pick again. */
export interface SavedWeek extends Rec, PickedLists {
  name: string
}

/** How many days a plan covers, and how many of each meal of the day it has. */
export interface PlanSize {
  /** The meals of the day planned. */
  slots: Slot[]
  /** A whole number from 1 to `MAX_DAYS`. Left out for seven. */
  days?: number
  /** How many of each meal, at most one a day. Left out for one every day. */
  counts?: Partial<Record<Slot, number>>
}

/** One plan: a week, unless the settings say otherwise. See `currentWeek` for its id. */
export interface Week extends Rec, PickedLists {
  /** The day the first meal is eaten. A later plan follows on from the one before, so the app works its day out again. */
  start: DateString
  /** True once it has been started. Left out for a later plan, and for the first, which always has. */
  begun?: true
  /** Its own size, when that is not what the settings say: this plan while a change waits for the next, or a finished one. */
  size?: PlanSize
  /** Best-before dates, keyed by `ingredientKey(name)` from `match.ts`. */
  bestBefore: Record<string, DateString>
  /** True once the order was changed by hand; recording dates then leaves the order alone. */
  byHand: boolean
  /** Shopping list items ticked off, bought or already at home, by `ingredientKey(name)`; they leave this week's list. Left out when none. */
  have?: string[]
  /** For an item bought for only the first days of the plan, how many it covers, by `ingredientKey(name)`; 0 when only for an extra item or a batch. Left out when it covers them all. */
  haveDays?: Record<string, number>
  /** The ids of the extra items on this week's list, in the order added. Left out when none. */
  extras?: string[]
  /** When each tick, item, meal and date last changed, kept by `weekChanges.ts` so two people can change the week at once. Left out in a file from before it was kept. */
  changed?: Record<string, string>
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

export type FreezerKind = 'snack' | 'dessert'

export const FREEZER_KINDS: FreezerKind[] = ['snack', 'dessert']

/** Portions made on one day and still in the freezer. */
export interface Batch {
  made: DateString
  /** Portions left, a whole number from 1; an empty batch is left out. */
  left: number
}

/** A snack or dessert made at home in batches and frozen. Kept apart from the meals, so the week is never filled with it. */
export interface FreezerItem extends Rec {
  name: string
  kind: FreezerKind
  /** What one batch needs. */
  ingredients: Ingredient[]
  /** How to make it, in plain words. Left out when not written. */
  recipe?: string
  /** Portions one batch makes. */
  makes: number
  /** Time to make more when this many portions or fewer are left. */
  low: number
  /** Months it keeps its quality in the freezer. */
  months: number
  /** What is in the freezer, oldest first, one for each day a batch was made. */
  batches: Batch[]
  /** True while a batch is planned: its ingredients are on the shopping list. Left out otherwise. */
  toMake?: boolean
}

/** How the household plans and shops. */
export interface Planned extends Rec, PlanSize {
  /** How many plans after this one can be filled in. Left out for three. */
  ahead?: number
  /** How many days the shopping list covers. Left out for the days in a plan. */
  shopDays?: number
}

export interface MenuData {
  version: 1
  meals: Meal[]
  /** This plan and the later and finished ones. */
  weeks: Week[]
  /** The household's food preferences: at most one live record, whose id is `PREFS_ID`. Missing in files saved before preferences existed. */
  prefs?: Prefs[]
  /** The household's preferences in their own words, sent to Gemini: at most one live record, whose id is `PREFS_ID`, with its own change time. Missing in files saved before it existed. */
  likes?: Likes[]
  /** How many days and meals are planned, and how many days are shopped for: at most one live record, whose id is `PREFS_ID`. Missing until it is first changed, which means dinner only. */
  planned?: Planned[]
  /** Weeks of meals kept to pick again. Missing in files saved before they existed. */
  savedWeeks?: SavedWeek[]
  /** The saved extra items. Missing in files saved before extra items existed. */
  extras?: Extra[]
  /** Snacks and desserts made at home and frozen. Missing in files saved before they existed. */
  freezer?: FreezerItem[]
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
export const MAX_DAYS = 14
export const MAX_AHEAD = 8
export const MAX_SHOP_DAYS = 28

/** An error whose message is shown to the user as it is. */
export class MenuError extends Error {}

export function emptyMenu(): MenuData {
  return { version: 1, meals: [], weeks: [] }
}
