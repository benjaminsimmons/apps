import { agePension, PENSION_AGE } from './agePension.ts'
import type { Income, PlanInputs } from './types.ts'
import { superAdded, takeHome, taxOnInterest } from './tax.ts'

/** Super can be used from this age once stopped work, and from `SUPER_AGE_WORKING` even while working. */
export const SUPER_AGE = 60
export const SUPER_AGE_WORKING = 65
/** A cent, so rounding inside the sums never decides an answer. */
const CENT = 0.01

export function totalPay(incomes: Income[]): number {
  return incomes.reduce((sum, income) => sum + income.pay, 0)
}

/** What a partner earns a year now, before tax; 0 with no partner, or one who has stopped work. */
export function partnerPay(inputs: PlanInputs): number {
  const p = inputs.partner
  return p === null || p.retireAge <= p.age ? 0 : totalPay(p.incomes)
}

interface Earner {
  /** The month from now they stop work, and the month their super can be used. */
  stop: number
  unlock: number
  /** A year, before tax, while working. */
  pay: number
  /** Each month while working. */
  takeHome: number
  superAdded: number
  super: number
}

/** What the household has at the start of a month. */
export interface Moment {
  /** Everything outside super, for the couple. */
  savings: number
  /** Each person's super, theirs after the person's own. */
  supers: { balance: number; locked: boolean }[]
  /** The Age Pension they get a year, at this month's rate. */
  pension: number
  /** What is owed on the home, in today's dollars. */
  debt: number
}

function earner(age: number, stop: number, balance: number, pay: number, superRate: number): Earner {
  const stopAge = age * 12 + stop
  const unlockAge = Math.min(Math.max(SUPER_AGE * 12, stopAge), SUPER_AGE_WORKING * 12)
  return { stop, unlock: Math.max(0, unlockAge - age * 12), pay, takeHome: takeHome(pay) / 12, superAdded: superAdded(pay, superRate) / 12, super: balance }
}

/** The person first, then their partner if there is one. */
export function earners(inputs: PlanInputs, pay: number, stop: number): Earner[] {
  const p = inputs.partner
  const own = earner(inputs.age, stop, inputs.superSavings, pay, inputs.superRate)
  return p === null ? [own] : [own, earner(p.age, Math.max(0, p.retireAge - p.age) * 12, p.superSavings, partnerPay(inputs), inputs.superRate)]
}

/** The savings and any super that has unlocked. */
export function usable(moment: Pick<Moment, 'savings' | 'supers'>): number {
  return moment.supers.reduce((sum, s) => sum + (s.locked ? 0 : s.balance), moment.savings)
}

/** The months from now the money has to last: until the younger of a couple reaches the last age. */
export function monthsToCover(inputs: PlanInputs): number {
  return (inputs.lastAge - Math.min(inputs.age, inputs.partner?.age ?? inputs.age)) * 12
}

export function workingSpending(inputs: PlanInputs): number {
  return inputs.workSpending ?? inputs.stages[0].spending
}

/** The month from now the extras stop; null when there are none, or they go on to the end. */
export function extrasStop(inputs: PlanInputs): number | null {
  return inputs.stretch === 0 || inputs.stretchToAge === null ? null : (inputs.stretchToAge - inputs.age) * 12
}

/** What a year costs at a month from now, with the extras, for someone who stops work at `stop`. */
export function spendingAt(inputs: PlanInputs, month: number, stop: number): number {
  const extras = month < (extrasStop(inputs) ?? Infinity) ? inputs.stretch : 0
  if (month < stop) return workingSpending(inputs) + extras
  const stage = inputs.stages.find((s) => s.toAge === null || month < (s.toAge - inputs.age) * 12)
  return (stage ?? inputs.stages[inputs.stages.length - 1]).spending + extras
}

/** What the home brings in a month: `lump` all at once, and `flow` as borrowing that is paid out. */
export function fromHouse(inputs: PlanInputs, month: number): { lump: number; flow: number } {
  const h = inputs.house
  if (h === null) return { lump: 0, flow: 0 }
  const from = (h.age - inputs.age) * 12
  if (h.kind !== 'borrow-yearly') return { lump: month === from ? h.amount : 0, flow: 0 }
  const to = h.toAge === null ? Infinity : (h.toAge - inputs.age) * 12
  return { lump: 0, flow: month >= from && month < to ? h.amount / 12 : 0 }
}

/** What comes in and goes out during a month, in today's dollars. */
export interface Flows {
  takeHome: number
  superAdded: number
  pension: number
  house: number
  spending: number
  /** Interest on savings after inflation, before tax, and the tax on it. */
  interest: number
  interestTax: number
  /** Growth of super after inflation. */
  superGrowth: number
}

/** What growth of `rate` per cent a year is worth after inflation, as a share. */
export function real(inputs: PlanInputs, rate: number): number {
  return (1 + rate / 100) / (1 + inputs.inflation / 100) - 1
}

/** What savings and super are multiplied by each month, after inflation, at these rates a year. */
function monthlyRates(inputs: PlanInputs, savingsRate: number, superGrowth: number) {
  return { savingsRate, savingsGrow: (1 + real(inputs, savingsRate)) ** (1 / 12), superGrow: (1 + real(inputs, superGrowth)) ** (1 / 12) }
}

/** How much savings and super grow a year in today's dollars, per cent, with savings after tax at what the couple earns now. */
export function growthNow(inputs: PlanInputs, pay: number): { savings: number; super: number } {
  const savings = totalSavings(inputs)
  const pays = inputs.partner === null ? [pay] : [pay, partnerPay(inputs)]
  // With nothing saved yet, the rate the first dollar would grow at.
  const base = savings === 0 ? 1 : savings
  const tax = taxOnInterest(pays, (base * inputs.savingsRate) / 100) / base
  return { savings: (real(inputs, inputs.savingsRate) - tax) * 100, super: real(inputs, inputs.superGrowth) * 100 }
}

function totalSavings(inputs: PlanInputs): number {
  return inputs.savings + (inputs.partner?.savings ?? 0)
}

/**
 * Lives the plan a month at a time: the month from now the money that can be used runs out, or null when it never does. Money needed is taken out at
 * the start of a month, from savings first and then from super that has unlocked, and money saved goes in at the end of it.
 * Interest on savings is taxed as it is earned; the Age Pension is not, as offsets cover the tax on it. Money from the home is not income, but counts as savings once it is there. `see` is told what there is at the start of each month, and `flowed` what came in and went out during it.
 */
export function runsOut(inputs: PlanInputs, pay: number, stop: number, see?: (month: number, moment: Moment) => void, flowed?: (month: number, flows: Flows) => void): number | null {
  const people = earners(inputs, pay, stop)
  const usual = monthlyRates(inputs, inputs.savingsRate, inputs.superGrowth)
  const poor = inputs.poor
  const bad = poor === undefined ? usual : monthlyRates(inputs, 0, poor.superGrowth)
  const ages = inputs.partner === null ? [inputs.age] : [inputs.age, inputs.partner.age]
  const end = monthsToCover(inputs)
  const debtGrows = (1 + real(inputs, inputs.house?.rate ?? 0)) ** (1 / 12)
  let savings = totalSavings(inputs)
  let debt = 0
  for (let month = 0; month <= end; month += 1) {
    const { savingsRate, savingsGrow, superGrow } = poor !== undefined && month >= poor.from && month < poor.to ? bad : usual
    const house = fromHouse(inputs, month)
    savings += house.lump
    if (inputs.house?.kind === 'borrow-once') debt += house.lump
    let net = house.flow - spendingAt(inputs, month, stop) / 12
    for (const p of people) {
      if (month < p.stop) net += p.takeHome
    }
    const supers = people.map((p) => ({ balance: p.super, locked: month < p.unlock }))
    const oldEnough = ages.map((age) => age * 12 + month >= PENSION_AGE * 12)
    const pension = agePension(inputs.agePension, {
      couple: people.length > 1, eligible: oldEnough.filter((old) => old).length,
      // Super is left out until its owner reaches the pension age, even once they can use it.
      assets: people.reduce((sum, p, i) => sum + (oldEnough[i] ? p.super : 0), savings), pay: people.reduce((sum, p) => sum + (month < p.stop ? p.pay : 0), 0),
    })
    net += pension / 12
    see?.(month, { savings, supers, pension, debt })
    if (month === end) break
    debt = (debt + house.flow) * debtGrows
    let owed = Math.max(0, -net)
    const spendFrom = (balance: number) => { const taken = Math.min(balance, owed); owed -= taken; return balance - taken }
    savings = spendFrom(savings)
    const tax = taxOnInterest(people.map((p) => (month < p.stop ? p.pay : 0)), (savings * savingsRate) / 100) / 12
    const interest = savings * (savingsGrow - 1)
    savings += interest - tax + Math.max(0, net)
    for (const p of people) if (month >= p.unlock) p.super = spendFrom(p.super)
    if (owed > CENT) return month
    const superGrowth = people.reduce((sum, p) => sum + p.super * (superGrow - 1), 0)
    for (const p of people) p.super = p.super * superGrow + (month < p.stop ? p.superAdded : 0)
    if (flowed === undefined) continue
    const working = people.filter((p) => month < p.stop)
    flowed(month, {
      takeHome: working.reduce((sum, p) => sum + p.takeHome, 0), superAdded: working.reduce((sum, p) => sum + p.superAdded, 0),
      pension: pension / 12, house: house.lump + house.flow, spending: spendingAt(inputs, month, stop) / 12, interest, interestTax: tax, superGrowth,
    })
  }
  return null
}

/** True when the money that can be used never runs out. */
export function lasts(inputs: PlanInputs, pay: number, stop: number): boolean {
  return runsOut(inputs, pay, stop) === null
}
