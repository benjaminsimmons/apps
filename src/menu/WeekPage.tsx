import type { JSX } from 'react'
import type { MenuActions } from './actions.ts'
import { DaysView } from './DaysView.tsx'
import { plannedSlots } from './slots.ts'
import type { MenuData } from './types.ts'
import { planDays, weekItems } from './views.ts'
import { currentWeek } from './week.ts'
import { weekDays } from './weekDays.ts'
import { WeekView } from './WeekView.tsx'

/** Menu planner's page for the week: a line for each day, or each day's meals when more than one is planned. */
export function WeekPage({ data, actions }: { data: MenuData; actions: MenuActions }): JSX.Element {
  const week = currentWeek(data)
  const slots = plannedSlots(data)
  const about = {
    hasDates: Object.keys(week?.bestBefore ?? {}).length > 0, datesToCheck: weekItems(data).length > 0, byHand: week?.byHand ?? false,
    onSort: () => { actions.sortWeek() },
  }
  if (slots.length === 1) return <WeekView {...about} days={planDays(data, slots[0])} onMove={(id, step, at) => { actions.moveMeal(id, step, slots[0], at) }} />
  return <DaysView {...about} days={weekDays(data)} onMove={(slot, id, step, at) => actions.moveMeal(id, step, slot, at)} />
}
