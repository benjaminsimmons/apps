import type { JSX } from 'react'
import type { MenuActions } from './actions.ts'
import { PickView } from './PickView.tsx'
import { plannedSlots } from './slots.ts'
import type { DateString, MenuData } from './types.ts'
import { SavedWeeks } from './SavedWeeks.tsx'
import type { SavedWeekActions } from './savedWeekActions.ts'
import { savedWeekRows } from './savedWeeks.ts'
import { favouritesFirst, liveMeals } from './views.ts'
import { currentWeek, slotMeals } from './week.ts'

export interface PickPageProps {
  data: MenuData
  today: DateString
  /** The meal of the day in the address; the first one planned when it is none of them. */
  slot: string | undefined
  actions: MenuActions
  savedWeeks: SavedWeekActions
}

/** Menu planner's page for picking the week's meals, one meal of the day at a time. */
export function PickPage({ data, today, slot, actions, savedWeeks }: PickPageProps): JSX.Element {
  const tabs = plannedSlots(data).map((s) => ({ slot: s, picked: slotMeals(data, s).map((m) => m.id) }))
  const { slot: shown, picked } = tabs.find((t) => t.slot === slot) ?? tabs[0]
  const saved = savedWeekRows(data)
  return (
    <PickView key={shown} meals={favouritesFirst(liveMeals(data))} slot={shown} tabs={tabs.map((t) => ({ slot: t.slot, count: t.picked.length }))}
      picked={picked} start={currentWeek(data)?.start ?? null} today={today}
      onToggle={(id) => { actions.togglePick(id, shown) }} onDays={(id, step) => { actions.changeDays(id, step, shown) }}
      onStartWeek={(start, id) => (id === undefined ? actions.startWeek(start) : savedWeeks.pick(id, start))} saved={saved} onFill={() => actions.fillWeek(shown)}>
      <SavedWeeks rows={saved} picked={tabs.some((t) => t.picked.length > 0)} actions={savedWeeks} />
    </PickView>
  )
}
