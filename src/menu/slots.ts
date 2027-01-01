/** The meals of the day: which ones the household plans, and which ones a meal suits
 * ("Menu planner: set which meals to plan each day"). */
import { live, touch } from '../shared/records.ts'
import { NO_MEAL } from './meals.ts'
import { andList } from './words.ts'
import { MenuError, PREFS_ID, SLOTS, type Meal, type MenuData, type Slot } from './types.ts'

export const SLOT_LABELS: Record<Slot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner' }
export const SLOT_PLURALS: Record<Slot, string> = { breakfast: 'breakfasts', lunch: 'lunches', dinner: 'dinners' }
export const NO_SLOT = 'Leave at least one of breakfast, lunch and dinner ticked.'

/** The meals of the day named in something read from outside, in the day's order. */
export function slotsIn(value: unknown): Slot[] {
  return Array.isArray(value) ? SLOTS.filter((s) => value.includes(s)) : []
}

const orDinner = (slots: Slot[]): Slot[] => (slots.length === 0 ? ['dinner'] : slots)

/** What the household plans each day; dinner until they choose. */
export function plannedSlots(data: MenuData): Slot[] {
  return orDinner(slotsIn(live(data.planned ?? []).find((p) => p.id === PREFS_ID)?.slots))
}

/** Chooses what to plan each day. Meals picked for one that is no longer planned stay picked, out of sight. */
export function setPlanned(data: MenuData, slots: Slot[], now: Date): MenuData {
  const chosen = slotsIn(slots)
  if (chosen.length === 0) throw new MenuError(NO_SLOT)
  return { ...data, planned: [{ id: PREFS_ID, slots: chosen, updatedAt: now.toISOString() }] }
}

/** The meals of the day a meal suits; dinner until it is marked. */
export function goodFor(meal: Pick<Meal, 'slots'>): Slot[] {
  return orDinner(slotsIn(meal.slots))
}

/** In words, such as `Lunch and dinner`. */
export function slotsLine(meal: Pick<Meal, 'slots'>): string {
  return andList(goodFor(meal).map((s) => SLOT_LABELS[s]))
}

/** Marks the meals of the day a meal suits. Dinner alone is what an unmarked meal suits, so it is left out. */
export function setGoodFor(data: MenuData, id: string, slots: Slot[], now: Date): MenuData {
  const meal = live(data.meals).find((m) => m.id === id)
  if (meal === undefined) throw new MenuError(NO_MEAL)
  const chosen = slotsIn(slots)
  if (chosen.length === 0) throw new MenuError(NO_SLOT)
  const next: Meal = touch({ ...meal, slots: chosen }, now)
  if (chosen.length === 1 && chosen[0] === 'dinner') delete next.slots
  return { ...data, meals: data.meals.map((m) => (m === meal ? next : m)) }
}
