import { useState, type JSX, type ReactNode } from 'react'
import { isActive } from './active.ts'
import type { MenuActions } from './actions.ts'
import { currentWeek } from './currentWeek.ts'
import { DaysView } from './DaysView.tsx'
import { FirstDay } from './FirstDay.tsx'
import { hasEnded } from './nextPlan.ts'
import { NextPlan } from './NextPlan.tsx'
import { planName, planPhrase } from './plans.ts'
import { planRows } from './planRows.ts'
import { mealLimit, planSize, plannedSlots } from './slots.ts'
import type { DateString, MenuData } from './types.ts'
import { liveMeals, planDays, weekItems } from './views.ts'
import { weekDays } from './weekDays.ts'
import { WeekView } from './WeekView.tsx'
import type { MealsState } from './WeekFrame.tsx'

export interface WeekPageProps {
  /** Everything, with this week as it is. */
  all: MenuData
  /** The data with the chosen week standing in as this one. */
  data: MenuData
  /** Which week is chosen: 0 for this one. */
  ahead: number
  today: DateString
  /** Changes to the chosen week. */
  actions: MenuActions
  /** Changes to this week. */
  current: MenuActions
  /** The row of weeks. */
  plans: ReactNode
}

/** Menu planner's page for a week: a line for each day, or each day's meals when more than one is planned. */
export function WeekPage({ all, data, ahead, today, actions, current, plans }: WeekPageProps): JSX.Element {
  const [started, setStarted] = useState(false)
  const week = currentWeek(data)
  const slots = plannedSlots(data)
  const begin = (start: DateString, keep: boolean) => { const ok = current.beginNext(start, keep); setStarted(ok); return ok }
  const next = ahead === 0 && <NextPlan data={all} today={today} onBegin={begin} />
  const ended = hasEnded(all, today)
  const allLive = liveMeals(all)
  const mealsState: MealsState = allLive.length === 0 ? 'none' : allLive.every((m) => !isActive(m)) ? 'inactive' : 'some'
  const about = {
    hasDates: Object.keys(week?.bestBefore ?? {}).length > 0, datesToCheck: weekItems(data).length > 0, byHand: week?.byHand ?? false,
    onSort: () => { actions.sortWeek() }, title: planName(all, ahead), week: planPhrase(all, ahead),
    plans: <>{started && <p role="status">{planRows(all)[0]?.days + ' is now ' + planName(all, 0).toLowerCase() + '.'}</p>}{plans}{ended && next}</>,
    after: ahead === 0 && week !== null && <div className="week-tools">{!ended && next}<FirstDay name={planName(all, 0).toLowerCase()} start={week.start} onSave={current.setFirstDay} /></div>,
    mealsState,
  }
  if (slots.length === 1) {
    return <WeekView {...about} days={planDays(data, slots[0])} limit={mealLimit(planSize(data), slots[0])} slot={slots[0]} start={week?.start} onMove={(id, step, at) => { actions.moveMeal(id, step, slots[0], at) }} />
  }
  return <DaysView {...about} days={weekDays(data)} onMove={(slot, id, step, at) => actions.moveMeal(id, step, slot, at)} />
}
