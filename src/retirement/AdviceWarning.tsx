import type { JSX } from 'react'
import { RATES_CHECKED } from './tax.ts'

/** Shown wherever there is an answer: it is an estimate, how old the rates are, and where to check it. */
export function AdviceWarning(): JSX.Element {
  return (
    <p className="retirement-warning" role="note">
      <strong>An estimate, not financial advice.</strong> {'Rates and rules are as at ' + RATES_CHECKED + ' and can change. See a licensed financial adviser before you act on it. '}
      <a href="#/retirement/checks">Check the calculations</a>
    </p>
  )
}
