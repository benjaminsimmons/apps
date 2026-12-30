import type { PlanInputs } from './types.ts'
import { runsOut } from './household.ts'

/** What there is as a year of the plan starts, in today's dollars. */
export interface YearPoint {
  /** The person's age. */
  age: number
  savings: number
  /** Each person's super, theirs after the person's own. */
  supers: number[]
}

/** Every year of the plan on this pay, from now to its end. */
export function yearPoints(inputs: PlanInputs, pay: number): YearPoint[] {
  const points: YearPoint[] = []
  runsOut(inputs, pay, (inputs.retireAge - inputs.age) * 12, (month, { savings, supers }) => {
    if (month % 12 === 0) points.push({ age: inputs.age + month / 12, savings, supers: supers.map((s) => s.balance) })
  })
  return points
}
