import { useMemo, useState, type JSX } from 'react'
import type { PlanInputs, Scenario } from './types.ts'
import { START_RATES } from './form.ts'
import { payNeeded } from './plan.ts'
import { PENSION_RATES_FROM } from './agePension.ts'
import { RATES_CHECKED, TAX_YEAR } from './tax.ts'
import { CheckRates } from './CheckRates.tsx'
import { CheckWorking } from './CheckWorking.tsx'

export interface ChecksPageProps {
  scenarios: Scenario[]
}

const EXAMPLE: PlanInputs = {
  age: 40, retireAge: 60, superSavings: 150_000, savings: 50_000, stages: [{ spending: 60_000, toAge: null }], stretch: 0, stretchToAge: null, workSpending: null,
  ...START_RATES, lastAge: 95, superRate: 12, incomes: [], partner: null, agePension: 'homeowner', house: null,
}

const ASSUMES = [
  'Pay, spending, tax bands, pension rates and limits all rise with prices, every year. Real ones do not rise evenly.',
  'Growth, interest and inflation are the same every year. Real returns go up and down, and a bad run early in retirement can use the money up much sooner. "If investments do badly for a few years" on a plan tries one.',
  'Tax is for an Australian resident, with no deductions, other offsets, Medicare levy surcharge or study loan.',
  'You save everything you do not spend, outside super, and take only what you need out of super.',
  'Savings are used first, then your super, then your partner\'s.',
  'Today\'s tax, super and pension rules never change.',
  'Spending for a couple does not drop when one of you dies.',
]

/** Everything needed to check the app's sums by hand, with how old the rates are and what the answers are not. */
export function ChecksPage({ scenarios }: ChecksPageProps): JSX.Element {
  const [chosen, setChosen] = useState(scenarios[0]?.id ?? '')
  const inputs = scenarios.find((s) => s.id === chosen)?.inputs ?? EXAMPLE
  const pay = useMemo(() => payNeeded(inputs), [inputs])
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Check the calculations</h1>
      <p className="subtitle">Every rate, assumption and formula the app uses, so you or an adviser can check them.</p>
      <div className="retirement-warning" role="note">
        <h2>Read this first</h2>
        <p><strong>This is an estimate, not financial advice.</strong> It does not consider your full circumstances. See a licensed financial adviser before you make a decision.</p>
        <p>{'Rates and rules are as at ' + RATES_CHECKED + ': tax for ' + TAX_YEAR + ', and the Age Pension from ' + PENSION_RATES_FROM + '. They change, and the app does not update them by itself. Check the official pages below.'}</p>
        <p><strong>No liability.</strong> The app comes with no warranty and may contain mistakes. You use it at your own risk. As far as the law allows, its maker is not liable for any loss from relying on it.</p>
      </div>
      <h2>What it assumes</h2>
      <ul>{ASSUMES.map((a) => <li key={a}>{a}</li>)}</ul>
      <p><a href="#/retirement/how-it-works">How it works</a> explains these in more detail.</p>
      <CheckRates />
      <h2>Choose a plan to check</h2>
      <div className="retirement-step">
        <label htmlFor="retirement-check">Plan</label>
        <select id="retirement-check" value={chosen} onChange={(event) => setChosen(event.target.value)}>
          {scenarios.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          <option value="">Example with made-up numbers</option>
        </select>
      </div>
      {pay === null ? <p className="empty">No amount of pay reaches this plan, so there is nothing to check.</p> : <CheckWorking inputs={inputs} pay={pay} />}
    </section>
  )
}
