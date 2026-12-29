import { useMemo, type JSX } from 'react'
import type { PlanInputs } from './types.ts'
import { payNeeded, withoutExtras } from './plan.ts'
import { dollars } from './format.ts'

export interface PlanBarProps {
  inputs: PlanInputs
  /** True while a number is missing or wrong, so the answer shown is the last one. */
  waiting: boolean
  /** Goes to the full answer, below the numbers. */
  onDetails: () => void
}

/** The pay needed, kept in view at the top of the page while the numbers below it change. */
export function PlanBar({ inputs, waiting, onDetails }: PlanBarProps): JSX.Element {
  const key = JSON.stringify(inputs)
  const { pay, extras } = useMemo(() => {
    const p = JSON.parse(key) as PlanInputs
    return { pay: payNeeded(withoutExtras(p)), extras: p.stretch > 0 ? payNeeded(p) : null }
  }, [key])
  return (
    <div className={waiting ? 'retirement-bar waiting' : 'retirement-bar'}>
      <p>
        {pay === null ? 'No amount of pay reaches this plan.' : <>{'To retire at ' + inputs.retireAge + ': '}<strong>{dollars(pay)}</strong> a year</>}
        {pay !== null && extras !== null && <span>{dollars(extras) + ' with extras'}</span>}
        {waiting && <span>The last answer: a number below is missing or wrong.</span>}
      </p>
      <button type="button" className="secondary" disabled={waiting} onClick={onDetails}>See why</button>
    </div>
  )
}
