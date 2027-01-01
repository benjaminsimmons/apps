import { todayString } from '../shared/dates.ts'
import { touch } from '../shared/records.ts'
import { changeFreezer, findFreezer } from './freezer.ts'
import { ingredientKey } from './match.ts'
import { everyDay } from './shopDays.ts'
import { haveList } from './shopping.ts'
import { currentWeek } from './currentWeek.ts'
import { startWeek } from './week.ts'
import type { MenuData } from './types.ts'

/** Puts a batch's ingredients on the shopping list. The list belongs to a week, so one starts today when there is none.
 * Ingredients ticked off for an earlier batch, and that nothing else on the list needs, go back to being bought. */
export function planBatch(data: MenuData, id: string, now: Date): MenuData {
  const item = findFreezer(data, id)
  const withWeek = currentWeek(data) === null ? startWeek(data, todayString(now), now) : data
  const needed = new Set(haveList(withWeek, everyDay(withWeek)).map((h) => h.key))
  const again = new Set(item.ingredients.map((i) => ingredientKey(i.name)).filter((k) => !needed.has(k)))
  const week = currentWeek(withWeek)
  const have = week?.have ?? []
  const next = !have.some((k) => again.has(k)) ? withWeek
    : { ...withWeek, weeks: withWeek.weeks.map((w) => (w === week ? touch({ ...w, have: have.filter((k) => !again.has(k)) }, now) : w)) }
  return changeFreezer(next, id, now, (i) => ({ ...i, toMake: true }))
}

/** Takes a planned batch's ingredients off the shopping list. */
export function cancelBatch(data: MenuData, id: string, now: Date): MenuData {
  return changeFreezer(data, id, now, (i) => {
    const next = { ...i }
    delete next.toMake
    return next
  })
}
