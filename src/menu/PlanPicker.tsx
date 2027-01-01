import type { JSX } from 'react'
import type { PlanRow } from './planRows.ts'

export interface PlanPickerProps {
  /** `planRows(data)`. */
  rows: PlanRow[]
  /** Which is chosen: 0 for this week. */
  ahead: number
  onChoose: (ahead: number) => void
}

/** The row of weeks to move between; nothing when there is only one. */
export function PlanPicker({ rows, ahead, onChoose }: PlanPickerProps): JSX.Element | null {
  if (rows.length < 2) return null
  return (
    <ul className="plan-row" aria-label="Weeks">
      {rows.map((r, i) => (
        <li key={r.name}>
          <button type="button" className="secondary" aria-pressed={i === ahead} onClick={() => onChoose(i)}>
            <strong>{r.name}</strong> <span>{r.days}</span> <span>{r.picked}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
