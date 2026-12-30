import type { PlanInputs } from './types.ts'
import { earners, extrasStop, lasts, monthsToCover, partnerPay, runsOut, spendingAt, SUPER_AGE, totalPay, type Moment } from './household.ts'
import { PENSION_AGE } from './agePension.ts'
import { dollars, houseEvents } from './format.ts'
import { superAdded, takeHome } from './tax.ts'
import { yearPoints, type YearPoint } from './years.ts'

/** No pay above this is looked at. */
const HIGHEST_PAY = 10_000_000
/** The pay needed is rounded up to this. */
const ROUND = 100
export const BANDS_EACH_SIDE = 5

const targetMonths = (inputs: PlanInputs) => (inputs.retireAge - inputs.age) * 12

/** The same plan with nothing spent on extras. */
export function withoutExtras(inputs: PlanInputs): PlanInputs {
  return { ...inputs, stretch: 0 }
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
  /** Kept from pay each year after spending and extras, now; below 0 when savings are drawn on. */
  saving: number
  /** What employers add to super each year, now. */
  superEachYear: number
  /** Months between stopping and using super. */
  selfFunded: number
  /** What there is at each turning point. */
  timeline: TimelineRow[]
  /** What there is at the start of every year, for the chart. */
  years: YearPoint[]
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
  const changes = new Set(inputs.stages.map((s) => (s.toAge === null ? end : (s.toAge - inputs.age) * 12)).filter((at) => at > own.stop && at < end))
  const extras = extrasStop(inputs)
  if (extras !== null && extras < end) {
    turns.push([extras, 'Extras stop'])
    // Stopping work changes spending anyway, and has its own row.
    if (extras !== own.stop) changes.add(extras)
  }
  for (const [age, what] of houseEvents(inputs.house)) if ((age - inputs.age) * 12 < end) turns.push([(age - inputs.age) * 12, what])
  const both = (PENSION_AGE - Math.min(inputs.age, inputs.partner?.age ?? PENSION_AGE)) * 12
  if (inputs.agePension !== 'none' && inputs.partner !== null && both < end) turns.push([both, 'You are both old enough for the Age Pension'])
  for (const at of changes) turns.push([at, 'Spending changes to ' + dollars(spendingAt(inputs, at, own.stop)) + ' a year'])
  turns.push([end, 'The end of the plan'])
  const rows: TimelineRow[] = []
  let pensioned = false
  runsOut(inputs, pay, targetMonths(inputs), (month, moment) => {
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

function bandOf(inputs: PlanInputs, pay: number, months: number | null, target: boolean): Band {
  return {
    pay, takeHome: takeHome(pay), late: months === null ? null : months - targetMonths(inputs),
    selfFunded: months === null ? 0 : Math.max(0, (SUPER_AGE - inputs.age) * 12 - months), target,
  }
}

/** What the person's pay now would do; null when they have not given it. */
export function nowBand(inputs: PlanInputs): Band | null {
  const now = totalPay(inputs.incomes)
  return now === 0 ? null : bandOf(inputs, now, monthsToRetire(inputs, now), false)
}

/** The pay that covers extras only until super unlocks, and the month from now the money runs out when super then pays for them; null when that is not a shortfall. */
export function extrasFromSuper(inputs: PlanInputs): { pay: number; runsOut: number } | null {
  if (inputs.stretch === 0 || inputs.age >= SUPER_AGE || (inputs.stretchToAge !== null && inputs.stretchToAge <= SUPER_AGE)) return null
  const pay = payNeeded({ ...inputs, stretchToAge: SUPER_AGE })
  const out = pay === null ? null : runsOut(inputs, pay, targetMonths(inputs))
  return pay === null || out === null ? null : { pay, runsOut: out }
}

/** What the extras add up to, and where the higher pay that covers them goes, in today's dollars. */
export interface ExtrasCost {
  /** Months of extras before and after stopping work, and what each costs altogether. */
  workingMonths: number
  retiredMonths: number
  working: number
  retired: number
  total: number
  /** Everything from here is a year, while the person works: the total shared over those years, */
  share: number
  /** the pay needed on top of the pay without extras, before tax, */
  pay: number
  tax: number
  takeHome: number
  /** what employers add to super on that pay, after its tax, */
  superAdded: number
  /** and the take-home pay and super together. */
  kept: number
}

/** `without` and `pay` are the pay needed without and with the extras. */
export function extrasCost(inputs: PlanInputs, without: number, pay: number): ExtrasCost {
  const stop = targetMonths(inputs)
  const end = monthsToCover(inputs)
  const months = Math.min(extrasStop(inputs) ?? end, end)
  const workingMonths = Math.min(months, stop)
  const total = (months / 12) * inputs.stretch
  const home = takeHome(pay) - takeHome(without)
  const inSuper = superAdded(pay, inputs.superRate) - superAdded(without, inputs.superRate)
  return {
    workingMonths, retiredMonths: months - workingMonths,
    working: (workingMonths / 12) * inputs.stretch, retired: ((months - workingMonths) / 12) * inputs.stretch, total,
    share: total / (stop / 12), pay: pay - without, tax: pay - without - home, takeHome: home, superAdded: inSuper, kept: home + inSuper,
  }
}

/** The pay needed, how the plan plays out, and pay in steps above and below with when each would let the person retire; null when no pay is enough. */
export function planFor(inputs: PlanInputs, step: number): Plan | null {
  const pay = payNeeded(inputs)
  if (pay === null) return null
  const target = targetMonths(inputs)
  const bands: Band[] = []
  for (let i = BANDS_EACH_SIDE; i >= -BANDS_EACH_SIDE; i -= 1) {
    const each = pay + i * step
    if (each < 0) continue
    // The pay needed is rounded up, so it could reach the target a little early; it is shown as on target.
    bands.push(bandOf(inputs, each, i === 0 ? target : monthsToRetire(inputs, each), i === 0))
  }
  const partner = partnerPay(inputs)
  return {
    pay, takeHome: takeHome(pay), partnerTakeHome: takeHome(partner), saving: takeHome(pay) + takeHome(partner) - spendingAt(inputs, 0, target),
    superEachYear: superAdded(pay, inputs.superRate) + superAdded(partner, inputs.superRate),
    selfFunded: bandOf(inputs, pay, target, true).selfFunded, timeline: timelineOf(inputs, pay), years: yearPoints(inputs, pay), bands, now: nowBand(inputs),
  }
}
