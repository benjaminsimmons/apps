import type { Income, PlanInputs } from './types.ts'
import { superAdded, takeHome } from './tax.ts'

/** Super can be used from this age once stopped work, and from `SUPER_AGE_WORKING` even while working. */
export const SUPER_AGE = 60
const SUPER_AGE_WORKING = 65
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
}

function earner(age: number, stop: number, balance: number, pay: number, superRate: number): Earner {
  const stopAge = age * 12 + stop
  const unlockAge = Math.min(Math.max(SUPER_AGE * 12, stopAge), SUPER_AGE_WORKING * 12)
  return { stop, unlock: Math.max(0, unlockAge - age * 12), takeHome: takeHome(pay) / 12, superAdded: superAdded(pay, superRate) / 12, super: balance }
}

/** The person first, then their partner if there is one. */
export function earners(inputs: PlanInputs, pay: number, stop: number): Earner[] {
  const p = inputs.partner
  const own = earner(inputs.age, stop, inputs.superSavings, pay, inputs.superRate)
  return p === null ? [own] : [own, earner(p.age, Math.max(0, p.retireAge - p.age) * 12, p.superSavings, partnerPay(inputs), inputs.superRate)]
}

/** The savings and any super that has unlocked. */
export function usable(moment: Moment): number {
  return moment.supers.reduce((sum, s) => sum + (s.locked ? 0 : s.balance), moment.savings)
}

/** The months from now the money has to last: until the younger of a couple reaches the last age. */
export function monthsToCover(inputs: PlanInputs): number {
  return (inputs.lastAge - Math.min(inputs.age, inputs.partner?.age ?? inputs.age)) * 12
}

export function workingSpending(inputs: PlanInputs): number {
  return inputs.workSpending ?? inputs.spending
}

/**
 * Lives the plan a month at a time: true when the money that can be used never runs out. Money needed is taken out at
 * the start of a month, from savings first and then from
 * super that has unlocked, and money saved goes in at the end of it. `see` is told what there is at the start of each month.
 */
export function lasts(inputs: PlanInputs, pay: number, stop: number, see?: (month: number, moment: Moment) => void): boolean {
  const people = earners(inputs, pay, stop)
  const grow = (1 + inputs.growth / 100) ** (1 / 12)
  const end = monthsToCover(inputs)
  let savings = inputs.savings + (inputs.partner?.savings ?? 0)
  for (let month = 0; month <= end; month += 1) {
    let net = -(month < stop ? workingSpending(inputs) : inputs.spending) / 12
    for (const p of people) {
      if (month < p.stop) net += p.takeHome
    }
    see?.(month, { savings, supers: people.map((p) => ({ balance: p.super, locked: month < p.unlock })) })
    if (month === end) break
    let owed = Math.max(0, -net)
    const pay = (balance: number) => { const taken = Math.min(balance, owed); owed -= taken; return balance - taken }
    savings = pay(savings) * grow + Math.max(0, net)
    for (const p of people) if (month >= p.unlock) p.super = pay(p.super)
    if (owed > CENT) return false
    for (const p of people) p.super = p.super * grow + (month < p.stop ? p.superAdded : 0)
  }
  return true
}
