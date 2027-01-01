import type { JSX } from 'react'
import type { MenuActions } from './actions.ts'
import { currentWeek } from './currentWeek.ts'
import { liveExtras } from './extras.ts'
import { runningLow } from './freezer.ts'
import { ShopDays } from './ShopDays.tsx'
import { chosenRange, daysFrom, rangeText, type ChosenDays } from './shopDays.ts'
import { haveList, shoppingList } from './shopping.ts'
import { ShoppingView } from './ShoppingView.tsx'
import { shopNames } from './shops.ts'
import type { MenuData } from './types.ts'

export interface ShoppingPageProps {
  data: MenuData
  actions: MenuActions
  /** The days chosen for this shop only; null for the settings' own. */
  chosen: ChosenDays | null
  onChoose: (chosen: ChosenDays | null) => void
}

/** Menu planner's shopping list, for the days chosen on it: the settings' days until they are changed here. */
export function ShoppingPage({ data, actions, chosen: kept, onChoose }: ShoppingPageProps): JSX.Element {
  const week = currentWeek(data)
  const chosen = kept?.week === week?.id ? kept : null
  const range = chosenRange(data, chosen)
  const days = range === null ? 0 : daysFrom(range.from, range.to)
  return (
    <ShoppingView groups={shoppingList(data, range)} have={haveList(data, range)} extras={liveExtras(data)} shops={shopNames(data)}
      lowInFreezer={runningLow(data).map((i) => i.name)} from={range?.from}
      onHave={(key, bought) => { actions.toggleHave(key, bought, range ?? undefined) }} onAddExtra={actions.addExtraToWeek}
      onRemoveExtra={(id) => { actions.removeExtraFromWeek(id) }}>
      {range !== null && week !== null && (
        <ShopDays from={chosen?.from ?? range.from} days={chosen?.days ?? days} summary={rangeText(data, range)} changed={chosen !== null}
          onChange={(from, count) => onChoose({ from, days: count, week: week.id })} onUsual={() => onChoose(null)} />
      )}
    </ShoppingView>
  )
}
