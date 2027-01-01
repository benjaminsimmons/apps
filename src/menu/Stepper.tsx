import type { JSX } from 'react'

export interface StepperProps {
  /** What the number is, such as `Days in each plan`. */
  label: string
  value: number
  least: number
  most: number
  disabled?: boolean
  onChange: (value: number) => void
}

/** A whole number with a button each side. */
export function Stepper({ label, value, least, most, disabled = false, onChange }: StepperProps): JSX.Element {
  // The buttons are only marked as off at the ends, not disabled, so the one just pressed keeps the focus.
  const button = (step: -1 | 1, off: boolean) => (
    <button type="button" className="secondary" disabled={disabled} aria-disabled={off} aria-label={(step === 1 ? 'More: ' : 'Fewer: ') + label}
      onClick={() => { if (!off) onChange(value + step) }}>{step === 1 ? '+' : '−'}</button>
  )
  return (
    <span className="pick-days" role="group" aria-label={label}>
      {button(-1, value <= least)}
      <span aria-live="polite">{value}</span>
      {button(1, value >= most)}
    </span>
  )
}
