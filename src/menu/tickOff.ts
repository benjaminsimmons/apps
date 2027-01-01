/** Ticking shopping list items off for the days shopped for. */
import { todayString } from '../shared/dates.ts'
import { live } from '../shared/records.ts'
import { ingredientKey } from './match.ts'
import { inPlan, openPlans } from './plans.ts'
import { eatenIn, needs, usualRange, withBought, type ShopRange } from './shopDays.ts'
import { currentWeek } from './currentWeek.ts'
import { putWeek, startWeek } from './week.ts'
import type { MenuData } from './types.ts'

/** Ticks a shopping list item off (by `ingredientKey(name)`), as bought or already at home, or puts it back on the list; whichever it
 * is not now, when `bought` is not given. It is ticked in each plan that needs it in the days shopped for, and only up to the last of them. */
export function toggleHave(data: MenuData, key: string, now: Date, bought?: boolean, range?: ShopRange): MenuData {
  // A batch planned for the freezer can be on the list with no week, such as after a restore, so one starts.
  const ready = currentWeek(data) === null ? startWeek(data, todayString(now), now) : data
  const shown = range ?? usualRange(ready)
  if (shown === null) return ready
  const tick = bought ?? currentWeek(ready)?.have?.includes(key) !== true
  const plans = new Set(eatenIn(ready, shown).filter((e) => needs(e.meal, key)).map((e) => e.ahead))
  // An extra item, a freezer batch, or something no longer on the list is ticked in this plan.
  const extras = live(ready.extras ?? []).filter((e) => currentWeek(ready)?.extras?.includes(e.id) === true)
  const batches = live(ready.freezer ?? []).filter((f) => f.toMake === true).flatMap((f) => f.ingredients)
  if (plans.size === 0 || [...extras, ...batches].some((e) => ingredientKey(e.name) === key)) plans.add(0)
  return openPlans(ready).reduce((next, _, ahead) => (!plans.has(ahead) ? next : inPlan(next, ahead, (plan) => {
    const week = currentWeek(plan)
    return week === null ? plan : putWeek(plan, withBought(plan, week, key, shown.to, tick), now)
  })), ready)
}
