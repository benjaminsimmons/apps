import { useState, type JSX } from 'react'
import type { MenuActions } from './actions.ts'
import { currentWeek } from './currentWeek.ts'
import { liveExtras } from './extras.ts'
import { runningLow } from './freezer.ts'
import { ShopDays } from './ShopDays.tsx'
import { rangeText, shopRange, usualRange } from './shopDays.ts'
import { haveList, shoppingList } from './shopping.ts'
import { ShoppingView } from './ShoppingView.tsx'
import { shopNames } from './shops.ts'
import { isValidDate } from '../shared/dates.ts'
import type { MenuData } from './types.ts'

/** Menu planner's shopping list, for the days chosen on it: the settings' days until they are changed here. */
export function ShoppingPage({ data, actions }: { data: MenuData; actions: MenuActions }): JSX.Element {
  /** The days chosen for this shop only. */
  const [chosen, setChosen] = useState<{ from: string; days: number } | null>(null)
  const usual = usualRange(data)
  const range = usual === null ? null : chosen === null || !isValidDate(chosen.from) ? usual : shopRange(chosen.from, chosen.days)
  const days = range === null ? 0 : Math.round((Date.parse(range.to) - Date.parse(range.from)) / 86400000) + 1
  return (
    <ShoppingView groups={shoppingList(data, range)} have={haveList(data, range)} extras={liveExtras(data)} shops={shopNames(data)}
      lowInFreezer={runningLow(data).map((i) => i.name)} from={range?.from}
      onHave={(key, bought) => { actions.toggleHave(key, bought, range ?? undefined) }} onAddExtra={actions.addExtraToWeek}
      onRemoveExtra={(id) => { actions.removeExtraFromWeek(id) }}>
      {range !== null && currentWeek(data) !== null && (
        <ShopDays from={chosen?.from ?? range.from} days={chosen?.days ?? days} summary={rangeText(data, range)} changed={chosen !== null}
          onChange={(from, count) => setChosen({ from, days: count })} onUsual={() => setChosen(null)} />
      )}
    </ShoppingView>
  )
}
