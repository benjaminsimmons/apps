/** The week day by day, when more than one meal a day is planned. */
import { addDays, dayLabel } from '../shared/dates.ts'
import { WEEK_SIZE, type DateString, type MenuData, type Slot } from './types.ts'
import { plannedSlots } from './slots.ts'
import { planDays, type PlanDay } from './views.ts'
import { currentWeek } from './week.ts'

export interface DayMeals {
  date: DateString
  /** For example `Mon 4 Jan`. */
  label: string
  /** Each planned meal of the day; `plan` is null when nothing is picked for it. */
  meals: { slot: Slot; plan: PlanDay | null }[]
}

/** The seven days of the week; none when no meal is picked for any of them. */
export function weekDays(data: MenuData): DayMeals[] {
  const week = currentWeek(data)
  const plans = plannedSlots(data).map((slot) => ({ slot, days: planDays(data, slot) }))
  if (week === null || plans.every((p) => p.days.length === 0)) return []
  return Array.from({ length: WEEK_SIZE }, (_, i) => {
    const date = addDays(week.start, i)
    return { date, label: dayLabel(date), meals: plans.map(({ slot, days }) => ({ slot, plan: days[i] ?? null })) }
  })
}
