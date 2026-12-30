import { MenuError, SEASONS, type DateString, type Meal, type MenuData, type Season } from './types.ts'
import { live, touch } from '../shared/records.ts'
import { NO_MEAL, addMeal } from './meals.ts'

export const SEASON_LABELS: Record<Season, string> = { summer: 'Summer', autumn: 'Autumn', winter: 'Winter', spring: 'Spring' }

/** Australia's season on a day: summer is December to February, and so on. */
export function seasonOf(date: DateString): Season {
  return SEASONS[Math.floor((Number(date.slice(5, 7)) % 12) / 3)]
}

/** The seasons named in something read from outside, in the year's order. */
export function seasonsIn(value: unknown): Season[] {
  return Array.isArray(value) ? SEASONS.filter((s) => value.includes(s)) : []
}

/** The seasons the meal is marked for; none when it suits all year. */
function marked(meal: Pick<Meal, 'seasons'>): Season[] {
  const seasons = seasonsIn(meal.seasons)
  return seasons.length === SEASONS.length ? [] : seasons
}

export function suits(meal: Pick<Meal, 'seasons'>, season: Season): boolean {
  const seasons = marked(meal)
  return seasons.length === 0 || seasons.includes(season)
}

/** The meal's seasons in words, such as `Autumn and winter`; `''` when it suits all year. */
export function seasonsLine(meal: Pick<Meal, 'seasons'>): string {
  const names = marked(meal).map((s, i) => (i === 0 ? SEASON_LABELS[s] : s))
  return names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]
}

/** The same meals with those that suit the season first, each group keeping its order. */
export function inSeasonFirst(meals: Meal[], season: Season): Meal[] {
  return [...meals.filter((m) => suits(m, season)), ...meals.filter((m) => !suits(m, season))]
}

function withSeasons(meal: Meal, seasons: Season[]): Meal {
  const next: Meal = { ...meal, seasons: seasonsIn(seasons) }
  if (next.seasons?.length === 0) delete next.seasons
  return next
}

function findMeal(data: MenuData, id: string): Meal {
  const meal = live(data.meals).find((m) => m.id === id)
  if (meal === undefined) throw new MenuError(NO_MEAL)
  return meal
}

/** Marks the seasons a meal suits; none means all year. */
export function setSeasons(data: MenuData, id: string, seasons: Season[], now: Date): MenuData {
  const meal = findMeal(data, id)
  return { ...data, meals: data.meals.map((m) => (m === meal ? touch(withSeasons(m, seasons), now) : m)) }
}

const ENDING = / \((summer|autumn|winter|spring)\)$/i

/** What a meal's version for a season is called, such as `Roast chicken (summer)`. */
function versionName(meal: Pick<Meal, 'name'>, season: Season): string {
  const ending = ' (' + season + ')'
  return meal.name.replace(ENDING, '').slice(0, 100 - ending.length).trim() + ending
}

/** The seasons a meal can still have a version for: not the only one it is for, nor one whose version is there already. */
export function versionsLeft(data: MenuData, meal: Meal): Season[] {
  const names = live(data.meals).map((m) => m.name.toLowerCase())
  const own = marked(meal)
  return SEASONS.filter((s) => !(own.length === 1 && own[0] === s) && !names.includes(versionName(meal, s).toLowerCase()))
}

/** Copies a meal as its version for one season, to change as wanted, and leaves the meal itself for its other seasons.
 * `ingredientIds` has one id for each ingredient, in order. */
export function copyForSeason(data: MenuData, id: string, season: Season, now: Date, copyId: string, ingredientIds: string[]): MenuData {
  const meal = findMeal(data, id)
  const next = addMeal(data, versionName(meal, season), now, copyId)
  const { ingredients, recipe, serves, cookFor, minutes, tags, favourite } = meal
  const same = { ...(recipe === undefined ? {} : { recipe }), ...(serves === undefined ? {} : { serves }), ...(cookFor === undefined ? {} : { cookFor }), ...(minutes === undefined ? {} : { minutes }), ...(tags === undefined ? {} : { tags }), ...(favourite === undefined ? {} : { favourite }) }
  const others = (marked(meal).length === 0 ? SEASONS : marked(meal)).filter((s) => s !== season)
  return {
    ...next,
    meals: next.meals.map((m) => {
      if (m.id === copyId) return { ...m, ...same, seasons: [season], ingredients: ingredients.map((i, n) => ({ ...i, id: ingredientIds[n] })) }
      return m.id === id && suits(m, season) && others.length > 0 ? touch(withSeasons(m, others), now) : m
    }),
  }
}
