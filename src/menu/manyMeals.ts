import { touch } from '../shared/records.ts'
import { MenuError } from './types.ts'
import { NO_MEAL, deleteMeal } from './meals.ts'
import { isOpen } from './plans.ts'
import { isActive } from './active.ts'
import { withoutMeals } from './weekLists.ts'
import type { Meal, MenuData } from './types.ts'

export const NONE_TICKED = 'Tick at least one meal first.'

/** The ids once each, after checking each is a live meal. */
function checked(data: MenuData, ids: string[]): string[] {
  if (ids.length === 0) throw new MenuError(NONE_TICKED)
  const once = ids.filter((id, i) => ids.indexOf(id) === i)
  for (const id of once) {
    if (!data.meals.some((m) => m.id === id && m.deleted !== true)) throw new MenuError(NO_MEAL)
  }
  return once
}

/** Deletes every ticked meal as one change, taking them out of this plan and the later ones. */
export function deleteMeals(data: MenuData, ids: string[], now: Date): MenuData {
  let next = data
  for (const id of checked(data, ids)) next = deleteMeal(next, id, now)
  return next
}

/** Makes every ticked meal active (true) or inactive (false) as one change; making them inactive takes them out of this plan and the later ones. */
export function setActive(data: MenuData, ids: string[], active: boolean, now: Date): MenuData {
  const once = checked(data, ids)
  const changed: string[] = []
  const meals = data.meals.map((m): Meal => {
    if (!once.includes(m.id) || isActive(m) === active) return m
    changed.push(m.id)
    if (!active) return touch({ ...m, inactive: true }, now)
    const back = { ...m }
    delete back.inactive
    return touch(back, now)
  })
  if (changed.length === 0) return data
  return { ...data, meals, weeks: active ? data.weeks : data.weeks.map((w) => (isOpen(data, w) ? withoutMeals(w, changed, now) : w)) }
}
