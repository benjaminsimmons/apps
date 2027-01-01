/** How many days and meals to plan, how far ahead, and how many days to shop for. One setting for the household. */
import { touch } from '../shared/records.ts'
import { openPlans, planAt, planName } from './plans.ts'
import { NO_SLOT, aheadCount, mealLimit, planSize, plannedRecord, settingsSize, shopDaysSet, sizeDays, slotsIn } from './slots.ts'
import { MAX_AHEAD, MAX_DAYS, MAX_SHOP_DAYS, MenuError, PREFS_ID, SLOTS, type MenuData, type PlanSize, type Planned, type Slot } from './types.ts'
import { currentWeek } from './currentWeek.ts'
import { slotMeals } from './week.ts'

export interface PlanChoice {
  days: number
  slots: Slot[]
  /** How many of each meal of the day, for those in `slots`. */
  counts: Record<Slot, number>
  ahead: number
  shopDays: number
}

/** When a change to the plans applies: this plan too, or only those after it. */
export type When = 'now' | 'next'

const within = (n: number, least: number, most: number): number => Math.min(most, Math.max(least, Math.round(n)))

/** The choices as they are now, for the plans after this one. */
export function planChoice(data: MenuData): PlanChoice {
  const size = settingsSize(data)
  const counts = Object.fromEntries(SLOTS.map((s) => [s, mealLimit(size, s)])) as Record<Slot, number>
  return { days: sizeDays(size), slots: size.slots, counts, ahead: aheadCount(data), shopDays: shopDaysSet(data) ?? sizeDays(size) }
}

function sizeOf(choice: PlanChoice): PlanSize {
  const days = within(choice.days, 1, MAX_DAYS)
  const slots = slotsIn(choice.slots)
  return { slots, days, counts: Object.fromEntries(slots.map((s) => [s, within(choice.counts[s], 1, days)])) }
}

const sameSize = (a: PlanSize, b: PlanSize): boolean => sizeDays(a) === sizeDays(b) && SLOTS.every((s) => a.slots.includes(s) === b.slots.includes(s) && (!a.slots.includes(s) || mealLimit(a, s) === mealLimit(b, s)))

/** True when the change would alter this plan, if made now. */
export function changesThisPlan(data: MenuData, choice: PlanChoice): boolean {
  return currentWeek(data) !== null && !sameSize(planSize(data), sizeOf(choice))
}

/** Saves the choices. With `next`, this plan keeps the size it has. */
export function setPlan(data: MenuData, choice: PlanChoice, when: When, now: Date): MenuData {
  const size = sizeOf(choice)
  if (size.slots.length === 0) throw new MenuError(NO_SLOT)
  const old = plannedRecord(data)
  const planned: Planned = { ...old, id: PREFS_ID, updatedAt: now.toISOString(), ...size, ahead: within(choice.ahead, 0, MAX_AHEAD) }
  const shopDays = within(choice.shopDays, 1, MAX_SHOP_DAYS)
  // Left out while it is the plan's own days, so it follows them.
  if (shopDays === size.days) delete planned.shopDays
  else planned.shopDays = shopDays
  const keep = when === 'next' && changesThisPlan(data, choice) ? planSize(data) : undefined
  const week = currentWeek(data)
  const weeks = data.weeks.map((w) => {
    if (w !== week || (keep === undefined && w.size === undefined) || (when === 'next' && keep === undefined)) return w
    const next = touch(w, now)
    if (keep === undefined) delete next.size
    else next.size = keep
    return next
  })
  return { ...data, planned: [planned], weeks }
}

/** The meals that would come off each plan, such as `Next week: Tacos, Soup`; none when nothing is lost. */
export function comesOff(data: MenuData, choice: PlanChoice, when: When): string[] {
  const after = setPlan(data, { ...choice, slots: choice.slots.length === 0 ? settingsSize(data).slots : choice.slots }, when, new Date(0))
  return openPlans(data).flatMap((plan, ahead) => {
    const kept = ahead > aheadCount(after) ? null : planAt(after, ahead)
    const lost = SLOTS.flatMap((slot) => {
      const left = kept === null || !planSize(kept).slots.includes(slot) ? [] : slotMeals(kept, slot).map((m) => m.id)
      const had = planSize(plan).slots.includes(slot) ? slotMeals(plan, slot) : []
      return had.filter((m) => { const at = left.indexOf(m.id); if (at >= 0) left.splice(at, 1); return at < 0 }).map((m) => m.name)
    })
    return lost.length === 0 ? [] : [planName(data, ahead) + ': ' + lost.join(', ')]
  })
}

/** The choice with other days in each plan. A meal planned every day stays so, and the shopping days follow while they match. */
export function withDays(choice: PlanChoice, days: number): PlanChoice {
  const counts = Object.fromEntries(SLOTS.map((s) => [s, choice.counts[s] === choice.days ? days : Math.min(days, choice.counts[s])])) as Record<Slot, number>
  return { ...choice, days, counts, shopDays: choice.shopDays === choice.days ? days : choice.shopDays }
}
