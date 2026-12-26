import type { PlanInputs } from './types.ts'
import { earners, lasts, monthsToCover, partnerPay, SUPER_AGE, totalPay, workingSpending, type Moment } from './household.ts'
import { dollars } from './format.ts'
import { superAdded, takeHome } from './tax.ts'

/** No pay above this is looked at. */
const HIGHEST_PAY = 10_000_000
/** The pay needed is rounded up to this. */
const ROUND = 100
export const BANDS_EACH_SIDE = 5

const targetMonths = (inputs: PlanInputs) => (inputs.retireAge - inputs.age) * 12

/** The same plan with its extras spent every year on top of everything else, now and in retirement. */
export function withStretch(inputs: PlanInputs): PlanInputs {
  return { ...inputs, stages: inputs.stages.map((s) => ({ ...s, spending: s.spending + inputs.stretch })), workSpending: workingSpending(inputs) + inputs.stretch, stretch: 0 }
}

/** The lowest pay, before tax, that lets the person retire on time with the money lasting; null when no pay does. */
export function payNeeded(inputs: PlanInputs): number | null {
  const works = (pay: number) => lasts(inputs, pay, targetMonths(inputs))
  if (!works(HIGHEST_PAY)) return null
  let low = 0
  let high = HIGHEST_PAY / ROUND
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (works(middle * ROUND)) high = middle
    else low = middle + 1
  }
  return high * ROUND
}

/** Months from now until someone on this pay could retire; null when it is never enough. Looks for the year, then the month in it. */
export function monthsToRetire(inputs: PlanInputs, pay: number): number | null {
  const most = (inputs.lastAge - inputs.age) * 12
  for (let year = 0; year < most; year += 12) {
    if (!lasts(inputs, pay, year)) continue
    for (let month = Math.max(0, year - 11); month < year; month += 1) if (lasts(inputs, pay, month)) return month
    return year
  }
  return null
}

export interface Band {
  pay: number
  takeHome: number
  /** Months after the target age, so below 0 is earlier; null when the pay is never enough to retire. */
  late: number | null
  /** Months between stopping and super. */
  selfFunded: number
  /** The pay that just reaches the target. */
  target: boolean
}

export interface TimelineRow extends Moment {
  month: number
  events: string[]
}

export interface Plan {
  pay: number
  takeHome: number
  partnerTakeHome: number
  /** Kept from pay each year after spending, now; below 0 when savings are drawn on. */
  saving: number
  /** What employers add to super each year, now. */
  superEachYear: number
  /** Months between stopping and using super. */
  selfFunded: number
  /** What there is at each turning point. */
  timeline: TimelineRow[]
  /** What the person's pay now would do; null when they have not given it. */
  now: Band | null
  bands: Band[]
}

/** What the household has when each thing changes; things in the same month share a row. */
function timelineOf(inputs: PlanInputs, pay: number): TimelineRow[] {
  const [own, partner] = earners(inputs, pay, targetMonths(inputs))
  const end = monthsToCover(inputs)
  const turns: [number, string][] = [[0, 'Now'], [own.stop, 'You stop work'], [own.unlock, 'Your super unlocks']]
  if (partner !== undefined) turns.push([partner.stop, 'Your partner stops work'], [partner.unlock, 'Your partner\'s super unlocks'])
  inputs.stages.forEach((s, i) => {
    const at = s.toAge === null ? end : (s.toAge - inputs.age) * 12
    if (at > own.stop && at < end) turns.push([at, 'Spending changes to ' + dollars(inputs.stages[i + 1].spending) + ' a year'])
  })
  turns.push([end, 'The end of the plan'])
  const rows: TimelineRow[] = []
  let pensioned = false
  lasts(inputs, pay, targetMonths(inputs), (month, moment) => {
    // What has already happened by now is part of Now.
    const events = turns.filter(([at, what]) => at === month && (month > 0 || what === 'Now')).map(([, what]) => what)
    if (moment.pension > 0 && !pensioned) {
      pensioned = true
      if (month > 0) events.push('Age Pension starts')
    }
    if (events.length > 0) rows.push({ month, events, ...moment })
  })
  return rows
}

/** The pay needed, how the plan plays out, and pay in steps above and below with when each would let the person retire; null when no pay is enough. */
export function planFor(inputs: PlanInputs, step: number): Plan | null {
  const pay = payNeeded(inputs)
  if (pay === null) return null
  const target = targetMonths(inputs)
  const selfFunded = (stop: number) => Math.max(0, (SUPER_AGE - inputs.age) * 12 - stop)
  const band = (each: number, months: number | null, isTarget: boolean): Band => ({
    pay: each, takeHome: takeHome(each), late: months === null ? null : months - target, selfFunded: months === null ? 0 : selfFunded(months), target: isTarget,
  })
  const bands: Band[] = []
  for (let i = BANDS_EACH_SIDE; i >= -BANDS_EACH_SIDE; i -= 1) {
    const each = pay + i * step
    if (each < 0) continue
    // The pay needed is rounded up, so it could reach the target a little early; it is shown as on target.
    bands.push(band(each, i === 0 ? target : monthsToRetire(inputs, each), i === 0))
  }
  const partner = partnerPay(inputs)
  const now = totalPay(inputs.incomes)
  return {
    pay, takeHome: takeHome(pay), partnerTakeHome: takeHome(partner), saving: takeHome(pay) + takeHome(partner) - workingSpending(inputs),
    superEachYear: superAdded(pay, inputs.superRate) + superAdded(partner, inputs.superRate),
    selfFunded: selfFunded(target), timeline: timelineOf(inputs, pay), bands,
    now: now === 0 ? null : band(now, monthsToRetire(inputs, now), false),
  }
}
