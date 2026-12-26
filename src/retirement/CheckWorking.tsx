import type { JSX } from 'react'
import type { PlanInputs } from './types.ts'
import { ledger } from './ledger.ts'
import { real } from './household.ts'
import { BANDS, superAdded, SUPER_PAY_LIMIT, SUPER_TAX, takeHome, taxOn, taxSteps } from './tax.ts'
import { dollars, share } from './format.ts'
import { CheckTable } from './CheckTable.tsx'

export interface CheckWorkingProps {
  inputs: PlanInputs
  /** The pay the plan needs, with its extras. */
  pay: number
}

const HEAD = ['Your age', 'Start', 'Take-home pay', 'Employer super', 'Age Pension', 'From house', 'Interest', 'Tax on interest', 'Super growth', 'Spending', 'End', 'Owed on house', 'Check']

/** The formulas with this plan's numbers in them, then every year of it added up again. */
export function CheckWorking({ inputs, pay }: CheckWorkingProps): JSX.Element {
  const steps = taxSteps(pay)
  const years = ledger(inputs, pay)
  const wrong = years.filter((y) => Math.abs(y.difference) >= 1).length
  const growth = (name: string, rate: number) => <li>{name + ': (1 + ' + share(rate / 100) + ') ÷ (1 + ' + share(inputs.inflation / 100) + ') − 1 = '}<strong>{share(real(inputs, rate)) + ' a year'}</strong></li>
  return (
    <>
      <h2>The formulas, with this plan's numbers</h2>
      <h3>Growth after inflation</h3>
      <p>(1 + rate) ÷ (1 + inflation) − 1. Each month uses the twelfth root of a year's growth.</p>
      <ul>
        {growth('Savings, before tax', inputs.savingsRate)}
        {growth('Super', inputs.superGrowth)}
        {inputs.house !== null && inputs.house.kind !== 'sell' && growth('What you owe on the house', inputs.house.rate)}
      </ul>
      <h3>{'Tax on ' + dollars(pay)}</h3>
      <CheckTable name="Tax on the pay needed" head={['Step', 'Amount']} rows={[
        ...BANDS.map(([from, rate], i) => [share(rate) + ' of pay above ' + dollars(from) + (i === BANDS.length - 1 ? '' : ', up to ' + dollars(BANDS[i + 1][0])), dollars(steps.bands[i])]),
        ['Less low income tax offset', dollars(-steps.offset)], ['Medicare levy', dollars(steps.medicare)],
        ['Tax', dollars(taxOn(pay))], ['Take-home pay', dollars(takeHome(pay))],
      ]} />
      <h3>Employer super</h3>
      <p>{'Pay up to ' + dollars(SUPER_PAY_LIMIT) + ' × ' + share(inputs.superRate / 100) + ' × (1 − ' + share(SUPER_TAX) + ') = '}<strong>{dollars(superAdded(pay, inputs.superRate)) + ' a year'}</strong></p>
      <h3>Tax on interest</h3>
      <p>Tax on pay with the interest added, less tax on pay alone. A couple share the interest equally. The tax is on all the interest, before inflation is taken off.</p>
      <h3>Age Pension</h3>
      <p>Full pension less the larger of two amounts, never below 0, for each person who is 67 or over. The assets test takes savings, and the super of anyone 67 or over, above the limit. The income test takes pay and what those savings and super are taken to earn, above its own limit.</p>
      <h3>Pay needed</h3>
      <p>{'The lowest pay, to the next $100, where the money you can use never runs out. For this plan it is '}<strong>{dollars(pay)}</strong>{inputs.stretch > 0 ? ' with the extras.' : '.'}</p>
      <h2>Year by year</h2>
      <p>Savings and super together, on that pay, in today's dollars. Start, plus what comes in and grows, less tax on interest and spending, should equal End. Interest and growth are after inflation, so they can be below 0. Scroll the table sideways to see every column.</p>
      <p role="status">{wrong === 0 ? 'All ' + years.length + ' years add up.' : wrong + ' of ' + years.length + ' years do not add up. Please do not rely on this plan.'}</p>
      <CheckTable name="Year by year" head={HEAD} rows={years.map((y) => [
        String(y.age), ...[y.start, y.takeHome, y.superAdded, y.pension, y.house, y.interest, -y.interestTax, y.superGrowth, -y.spending, y.end, y.debt].map(dollars), Math.abs(y.difference) < 1 ? 'Adds up' : 'Out by ' + dollars(y.difference),
      ])} />
    </>
  )
}
