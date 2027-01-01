/** The week day by day, when more than one meal a day is planned. */
import { addDays, dayLabel } from '../shared/dates.ts'
import { type DateString, type MenuData, type Slot } from './types.ts'
import { planSize, plannedSlots, sizeDays } from './slots.ts'
import { planDays, type PlanDay } from './views.ts'
import { currentWeek } from './currentWeek.ts'

export interface DayMeals {
  date: DateString
  /** For example `Mon 4 Jan`. */
  label: string
  /** Each planned meal of the day; `plan` is null when nothing is picked for it, which is `free` when it is left free on purpose. */
  meals: { slot: Slot; plan: PlanDay | null; free: boolean }[]
}

/** The plan's days; none when no meal is picked for any of them. */
export function weekDays(data: MenuData): DayMeals[] {
  const week = currentWeek(data)
  const size = planSize(data)
  const plans = plannedSlots(data).map((slot) => ({ slot, days: planDays(data, slot)}))
  if (week === null || plans.every((p) => p.days.length === 0)) return []
  return Array.from({ length: sizeDays(size) }, (_, i) => {
    const date = addDays(week.start, i)
    return { date, label: dayLabel(date), meals: plans.map(({ slot, days }) => ({ slot, plan: days[i] ?? null, free: days[i] === null })) }
  })
}
