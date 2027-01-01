import { runsOut } from './household.ts'
import { monthsToRetire, payNeeded } from './plan.ts'
import type { PlanInputs, PoorYears } from './types.ts'

/** A bad run to try on a plan: how many years, whether they end or begin when the person stops work, and what super does in each. */
export interface PoorRun {
  when: 'before' | 'after'
  years: number
  /** Super's growth in each of them, in per cent before inflation; below 0 when it falls. */
  superGrowth: number
}

/** The months from now a run covers, for someone who stops work at the target age. */
export function poorYears(inputs: PlanInputs, run: PoorRun): PoorYears {
  const stop = (inputs.retireAge - inputs.age) * 12
  const length = run.years * 12
  return run.when === 'before'
    ? { from: Math.max(0, stop - length), to: stop, superGrowth: run.superGrowth }
    : { from: stop, to: stop + length, superGrowth: run.superGrowth }
}

export interface PoorResult {
  /** The month from now the money runs out on the plan's pay; null when it still lasts. */
  runsOut: number | null
  /** Months from now until the person could retire on that pay; null when never. */
  retire: number | null
  /** The pay that would still reach the target; null when none does. */
  pay: number | null
}

/** What a bad run does to a plan on this pay. */
export function tryPoorYears(inputs: PlanInputs, pay: number, run: PoorRun): PoorResult {
  const poor: PlanInputs = { ...inputs, poor: poorYears(inputs, run) }
  return { runsOut: runsOut(poor, pay, (inputs.retireAge - inputs.age) * 12), retire: monthsToRetire(poor, pay), pay: payNeeded(poor) }
}
