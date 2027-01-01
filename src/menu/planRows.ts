/** The row of plans at the top of This week, Pick meals and Best-before dates. */
import { lastDay } from './nextPlan.ts'
import { daysText, openPlans, planName } from './plans.ts'
import { mealLimit, planSize, plannedSlots } from './slots.ts'
import { currentWeek } from './currentWeek.ts'
import { slotMeals, weekMeals } from './week.ts'
import type { MenuData } from './types.ts'

export interface PlanRow {
  /** Such as `Next week`. */
  name: string
  /** Such as `11 to 17 Jan`. */
  days: string
  /** How many dinners are picked, such as `3 of 5`; the first meal of the day planned when dinner is not. */
  picked: string
}

/** One for each plan that can be filled in; none before the first is started. */
export function planRows(data: MenuData): PlanRow[] {
  return openPlans(data).flatMap((plan, ahead) => {
    const [week, last] = [currentWeek(plan), lastDay(plan)]
    if (week === null || last === null) return []
    const slots = plannedSlots(plan)
    const slot = slots.includes('dinner') ? 'dinner' : slots[0]
    return [{
      name: planName(data, ahead), days: daysText(week.start, last),
      picked: weekMeals(plan).length === 0 ? 'Empty' : slotMeals(plan, slot).length + ' of ' + mealLimit(planSize(plan), slot),
    }]
  })
}

/** How many meals this plan has room for, all meals of the day together. */
export function places(data: MenuData): number {
  const size = planSize(data)
  return plannedSlots(data).reduce((sum, slot) => sum + mealLimit(size, slot), 0)
}

/** The meals picked in the other plans, by id, with the first plan each is in, such as `this week`. */
export function pickedElsewhere(data: MenuData, ahead: number): Map<string, string> {
  const found = new Map<string, string>()
  openPlans(data).forEach((plan, i) => {
    if (i !== ahead) for (const meal of weekMeals(plan)) if (!found.has(meal.id)) found.set(meal.id, planName(data, i).replace(/^./, (c) => c.toLowerCase()))
  })
  return found
}

/** The ids of the meals in the plans just before and after one. */
export function pickedBeside(data: MenuData, ahead: number): string[] {
  const plans = openPlans(data)
  return [ahead - 1, ahead + 1].flatMap((i) => (i < 0 || i >= plans.length ? [] : weekMeals(plans[i]).map((m) => m.id)))
}
