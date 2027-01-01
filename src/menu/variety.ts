import { live } from '../shared/records.ts'
import { todayString } from '../shared/dates.ts'
import { MenuError, WEEK_SIZE } from './types.ts'
import { currentWeek } from './currentWeek.ts'
import { addToDays, newWeek, putWeek, slotDays, slotMeals, weekFull } from './week.ts'
import { isActive } from './active.ts'
import { seasonOf, suits } from './season.ts'
import { goodFor, mealLimit, planSize, plannedSlots, sizeDays } from './slots.ts'
import { withIds } from './weekLists.ts'
import type { Meal, MenuData, Season, Slot } from './types.ts'

export const ALL_PICKED = 'Every meal that suits is picked already. Press + beside one to have it on more days, or add more meals that suit.'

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
 * The ids of the meals to add so there are `size`, chosen one at a time from the live meals not yet picked:
 * about `VEGETARIAN_NIGHTS` vegetarian nights, a main protein repeated only when nothing else is left, favourites first
 * on a tie, then the list's own order. The same meals always give the same choice.
 * Only meals that suit the meal of the day are chosen. With a season, meals marked only for other seasons are used last,
 * and those in `elsewhere`, picked for another meal of the day, just before them.
 */
export function pickVaried(meals: Meal[], picked: string[], season?: Season, slot: Slot = 'dinner', elsewhere: string[] = [], size = WEEK_SIZE): string[] {
  const counts = new Map<string, number>()
  const count = (m: Meal) => counts.set(groupOf(m), (counts.get(groupOf(m)) ?? 0) + 1)
  const all = live(meals)
  picked.flatMap((id) => all.find((m) => m.id === id) ?? []).forEach(count)
  const left = all.filter((m) => !picked.includes(m.id) && isActive(m) && goodFor(m).includes(slot))
  const total = (m: Meal) => cost(m, counts) + (season === undefined || suits(m, season) ? 0 : 1000) + (elsewhere.includes(m.id) ? 500 : 0)
  const chosen: string[] = []
  while (chosen.length + picked.length < size && left.length > 0) {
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

/** Fills one meal of the day's empty places with a varied choice (`pickVaried`), keeping the meals already picked; starts a week from today when there is none.
 * The meals in `near`, such as those in the plans beside this one, are used last. */
export function fillWeek(data: MenuData, now: Date, slot: Slot = 'dinner', near: string[] = []): MenuData {
  const week = currentWeek(data) ?? newWeek(todayString(now), now)
  const size = planSize(data)
  const limit = mealLimit(size, slot)
  const picked = slotMeals(data, slot).map((m) => m.id)
  if (picked.length >= limit) throw new MenuError(weekFull(limit))
  const elsewhere = [...near, ...plannedSlots(data).filter((s) => s !== slot).flatMap((s) => slotMeals(data, s).map((m) => m.id))]
  const add = pickVaried(data.meals, picked, seasonOf(week.start), slot, elsewhere, limit)
  if (add.length === 0) throw new MenuError(ALL_PICKED)
  return putWeek(data, withIds(week, slot, addToDays(slotDays(data, slot).map((m) => m?.id ?? ''), add, sizeDays(size))), now)
}

/** One line counting the meals' groups in the order first met, such as `Main proteins: chicken 2, vegetarian 2.`; `''` for no meals. */
export function mixLine(meals: Meal[]): string {
  if (meals.length === 0) return ''
  const counts = new Map<string, number>()
  for (const m of meals) counts.set(groupOf(m), (counts.get(groupOf(m)) ?? 0) + 1)
  return 'Main proteins: ' + Array.from(counts, ([group, n]) => group + ' ' + n).join(', ') + '.'
}
