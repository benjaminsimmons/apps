import type { JSX } from 'react'
import { SlotTicks } from './SlotTicks.tsx'
import type { Slot } from './types.ts'

export interface MealsToPlanProps {
  /** `plannedSlots(data)`. */
  planned: Slot[]
  onChange: (slots: Slot[]) => void
}

/** The setting for which meals of the day to plan; each tick is saved at once. */
export function MealsToPlan({ planned, onChange }: MealsToPlanProps): JSX.Element {
  return (
    <section aria-labelledby="planned-title">
      <h2 id="planned-title">Meals to plan each day</h2>
      <p>The week, "Pick meals" and the shopping list cover the ones you tick. Unticking one keeps its picked meals and brings them back when you tick it again, unless you start a new week first.</p>
      <SlotTicks id="plan" legend="At least one stays ticked." ticked={planned} onChange={onChange} />
    </section>
  )
}
