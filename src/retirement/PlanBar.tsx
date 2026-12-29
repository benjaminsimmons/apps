import { useMemo, type JSX } from 'react'
import type { PlanInputs } from './types.ts'
import { payNeeded, withoutExtras } from './plan.ts'
import { dollars } from './format.ts'

export interface PlanBarProps {
  inputs: PlanInputs
  /** Goes to the full answer, below the numbers. */
  onDetails: () => void
}

/** The pay needed, kept in view at the top of the page while the numbers below it change. */
export function PlanBar({ inputs, onDetails }: PlanBarProps): JSX.Element {
  const key = JSON.stringify(inputs)
  const { pay, extras } = useMemo(() => {
    const p = JSON.parse(key) as PlanInputs
    return { pay: payNeeded(withoutExtras(p)), extras: p.stretch > 0 ? payNeeded(p) : null }
  }, [key])
  return (
    <div className="retirement-bar">
      <p>
        {pay === null ? 'No amount of pay reaches this plan.' : <>{'To retire at ' + inputs.retireAge + ': '}<strong>{dollars(pay)}</strong> a year</>}
        {pay !== null && extras !== null && <span>{dollars(extras) + ' with extras'}</span>}
      </p>
      <button type="button" className="secondary" onClick={onDetails}>See why</button>
    </div>
  )
}
