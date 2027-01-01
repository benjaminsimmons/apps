import type { JSX } from 'react'
import { SLOT_LABELS } from './slots.ts'
import { SLOTS, type Slot } from './types.ts'

export interface SlotTicksProps {
  /** Starts each tick box's id. */
  id: string
  legend: string
  ticked: Slot[]
  onChange: (slots: Slot[]) => void
}

/** A tick box for each meal of the day. The last one ticked cannot be unticked. */
export function SlotTicks({ id, legend, ticked, onChange }: SlotTicksProps): JSX.Element {
  return (
    <fieldset className="seasons">
      <legend>{legend}</legend>
      {SLOTS.map((s) => (
        <div className="check" key={s}>
          <input id={id + '-' + s} type="checkbox" checked={ticked.includes(s)} disabled={ticked.length === 1 && ticked[0] === s}
            onChange={(e) => onChange(e.target.checked ? [...ticked, s] : ticked.filter((t) => t !== s))} />
          <label htmlFor={id + '-' + s}>{SLOT_LABELS[s]}</label>
        </div>
      ))}
    </fieldset>
  )
}
