import type { JSX } from 'react'
import { SlotTicks } from './SlotTicks.tsx'
import { goodFor, slotsLine } from './slots.ts'
import type { Meal, Slot } from './types.ts'

export interface MealSlotsProps {
  meal: Meal
  onSlots: (slots: Slot[]) => void
}

/** The meals of the day a meal suits. */
export function MealSlots({ meal, onSlots }: MealSlotsProps): JSX.Element {
  return (
    <details className="list-tools freezer-tools">
      <summary>{'Good for: ' + slotsLine(meal).toLowerCase()}</summary>
      <SlotTicks id="good-for" legend="Tick the meals it suits. At least one stays ticked." ticked={goodFor(meal)} onChange={onSlots} />
      <p className="hint">Choose which meals you plan each day in <a href="#/menu/settings">Settings</a>.</p>
    </details>
  )
}
