import type { JSX, ReactNode } from 'react'
import type { MenuActions } from './actions.ts'
import { currentWeek } from './currentWeek.ts'
import { PickView } from './PickView.tsx'
import { planPhrase } from './plans.ts'
import { pickedBeside, pickedElsewhere } from './planRows.ts'
import { mealLimit, planSize, plannedSlots } from './slots.ts'
import type { DateString, MenuData } from './types.ts'
import { SavedWeeks } from './SavedWeeks.tsx'
import type { SavedWeekActions } from './savedWeekActions.ts'
import { savedWeekRows } from './savedWeeks.ts'
import { favouritesFirst, liveMeals } from './views.ts'
import { slotMeals } from './week.ts'

export interface PickPageProps {
  /** Everything, with this week as it is. */
  all: MenuData
  /** The data with the chosen week standing in as this one. */
  data: MenuData
  /** Which week is chosen: 0 for this one. */
  ahead: number
  today: DateString
  /** The meal of the day in the address; the first one planned when it is none of them. */
  slot: string | undefined
  /** Changes to the chosen week. */
  actions: MenuActions
  savedWeeks: SavedWeekActions
  /** The row of weeks. */
  plans: ReactNode
}

/** Menu planner's page for picking a week's meals, one meal of the day at a time. */
export function PickPage({ all, data, ahead, today, slot, actions, savedWeeks, plans }: PickPageProps): JSX.Element {
  const tabs = plannedSlots(data).map((s) => ({ slot: s, limit: mealLimit(planSize(data), s), picked: slotMeals(data, s).map((m) => m.id) }))
  const { slot: shown, picked, limit } = tabs.find((t) => t.slot === slot) ?? tabs[0]
  return (
    <PickView key={shown} plan={ahead} meals={favouritesFirst(liveMeals(data))} slot={shown} tabs={tabs.map((t) => ({ slot: t.slot, count: t.picked.length, limit: t.limit }))}
      picked={picked} limit={limit} start={currentWeek(data)?.start ?? null} today={today} plans={plans} elsewhere={pickedElsewhere(all, ahead)}
      onToggle={(id) => { actions.togglePick(id, shown) }} onDays={(id, step) => { actions.changeDays(id, step, shown) }}
      onFill={() => actions.fillWeek(shown, pickedBeside(all, ahead))}>
      <SavedWeeks key={ahead} rows={savedWeekRows(data)} picked={tabs.some((t) => t.picked.length > 0)} week={planPhrase(all, ahead)} actions={savedWeeks} />
    </PickView>
  )
}
