import { live, touch } from '../shared/records.ts'
import { todayString } from '../shared/dates.ts'
import { MenuError, WEEK_ID, WEEK_SIZE } from './types.ts'
import { WEEK_FULL, currentWeek } from './week.ts'
import { isActive } from './active.ts'
import { seasonOf, suits } from './season.ts'
import type { Meal, MenuData, Season, Week } from './types.ts'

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
 * With a season, meals marked only for other seasons are used last.
 */
export function pickVaried(meals: Meal[], picked: string[], season?: Season): string[] {
  const counts = new Map<string, number>()
  const count = (m: Meal) => counts.set(groupOf(m), (counts.get(groupOf(m)) ?? 0) + 1)
  const all = live(meals)
  all.filter((m) => picked.includes(m.id)).forEach(count)
  const left = all.filter((m) => !picked.includes(m.id) && isActive(m))
  const total = (m: Meal) => cost(m, counts) + (season === undefined || suits(m, season) ? 0 : 1000)
  const chosen: string[] = []
  while (chosen.length + picked.length < WEEK_SIZE && left.length > 0) {
    let best = 0
    for (let i = 1; i < left.length; i++) {
      if (total(left[i]) < total(left[best])) best = i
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
  const add = pickVaried(data.meals, picked, seasonOf(week?.start ?? todayString(now)))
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
