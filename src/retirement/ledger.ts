import type { PlanInputs } from './types.ts'
import { fromHouse, runsOut, type Flows } from './household.ts'

/** A year of a plan: what there was, what came in and went out, and what was left. Savings and super together, in today's dollars. */
export interface LedgerYear extends Flows {
  /** The person's age as the year starts. */
  age: number
  start: number
  end: number
  /** Owed on the home at the end of the year. */
  debt: number
  /** What the start and the flows add up to, less `end`; anything but 0 is a mistake in the sums. */
  difference: number
}

const NOTHING: Flows = { takeHome: 0, superAdded: 0, pension: 0, house: 0, spending: 0, interest: 0, interestTax: 0, superGrowth: 0 }
const KEYS = Object.keys(NOTHING) as (keyof Flows)[]

/** Every whole year of the plan on this pay. */
export function ledger(inputs: PlanInputs, pay: number): LedgerYear[] {
  const totals: number[] = []
  const debts: number[] = []
  const years: Flows[] = []
  runsOut(inputs, pay, (inputs.retireAge - inputs.age) * 12, (month, { savings, supers, debt }) => {
    if (month % 12 !== 0) return
    // Money that comes from the home this month belongs to the year now starting.
    const lump = fromHouse(inputs, month).lump
    totals.push(supers.reduce((sum, s) => sum + s.balance, savings) - lump)
    debts.push(inputs.house?.kind === 'borrow-once' ? debt - lump : debt)
  }, (month, flows) => {
    const year = (years[Math.floor(month / 12)] ??= { ...NOTHING })
    for (const key of KEYS) year[key] += flows[key]
  })
  return totals.slice(1).map((end, i) => {
    const f = years[i]
    const start = totals[i]
    const adds = start + f.takeHome + f.superAdded + f.pension + f.house + f.interest - f.interestTax + f.superGrowth - f.spending
    return { ...f, age: inputs.age + i, start, end, debt: debts[i + 1], difference: adds - end }
  })
}
