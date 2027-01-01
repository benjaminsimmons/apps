/** The week's lists of picked meals, one for each meal of the day. A meal is in a list once for each day it is eaten. */
import { touch } from '../shared/records.ts'
import { SLOTS, type PickedLists, type Slot, type Week } from './types.ts'

const FIELDS = { breakfast: 'breakfastIds', lunch: 'lunchIds', dinner: 'mealIds' } as const

export function idsIn(week: PickedLists | null, slot: Slot): string[] {
  return week?.[FIELDS[slot]] ?? []
}

/** The week with one list changed; an empty list of breakfasts or lunches is left out. */
export function withIds<T extends PickedLists>(week: T, slot: Slot, ids: string[]): T {
  const next: T = { ...week, [FIELDS[slot]]: ids }
  if (slot !== 'dinner' && ids.length === 0) delete next[FIELDS[slot]]
  return next
}

/** True when the meal is picked for any meal of the day, planned now or not. */
export function isPicked(week: PickedLists, id: string): boolean {
  return SLOTS.some((slot) => idsIn(week, slot).includes(id))
}

/** The week without these meals, or the same one when it has none of them. */
export function withoutMeals(week: Week, gone: string[], now: Date): Week {
  return gone.some((id) => isPicked(week, id)) ? touch(changeLists(week, (ids) => ids.filter((id) => !gone.includes(id))), now) : week
}

/** The week with every list put through `change`. */
export function changeLists(week: Week, change: (ids: string[]) => string[]): Week {
  return SLOTS.reduce((next, slot) => withIds(next, slot, change(idsIn(week, slot))), week)
}

/** At most this many days: free ones are given up first, from the end, and then the last meals. */
export function fitDays<T>(all: T[], free: T, days: number): T[] {
  const next = [...all]
  while (next.length > days && next.includes(free)) next.splice(next.lastIndexOf(free), 1)
  return next.slice(0, days)
}
