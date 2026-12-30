import type { Rec } from '../shared/records.ts'
import type { PensionChoice } from './agePension.ts'

/** A job or other income; the name can be empty. */
export interface Income {
  name: string
  /** A year, before tax. */
  pay: number
}

/** What a year of retirement costs until the person is `toAge`; null for the last stage, which runs to the end. */
export interface Stage {
  spending: number
  toAge: number | null
}

/** A spouse or partner whose money is counted together with the person's own. */
export interface Partner {
  age: number
  /** The age they stop work; at or below `age` when they already have. */
  retireAge: number
  superSavings: number
  savings: number
  /** What they earn until they stop work, taxed together. */
  incomes: Income[]
}

/** Money taken out of the family home: kept from selling and buying something cheaper, or borrowed against it. */
export type HouseKind = 'sell' | 'borrow-once' | 'borrow-yearly'

export interface House {
  kind: HouseKind
  /** In today's dollars: all at once, or a year for `borrow-yearly`. */
  amount: number
  /** The person's age when it comes, or starts. */
  age: number
  /** For `borrow-yearly`, their age when it stops; null when it goes on to the end, and for the others. */
  toAge: number | null
  /** Interest on what is borrowed, before inflation; 0 for `sell`. */
  rate: number
}

/** Rates in per cent a year. */
export interface Rates {
  /** Interest on money outside super, as a bank advertises it: before tax and inflation. */
  savingsRate: number
  /** Growth of super, after the fees and tax inside it, before inflation. */
  superGrowth: number
  inflation: number
}

/** The rates the person wants new plans to start with; one record, so it keeps its own change time. */
export interface RateDefaults extends Rec, Rates {}

/** Months from now when investments do badly: super grows this much a year instead, before inflation, and savings earn nothing. */
export interface PoorYears {
  from: number
  /** The first month after them. */
  to: number
  superGrowth: number
}

/** What a plan is worked out from. Money is in today's dollars, and rates are per cent a year. */
export interface PlanInputs extends Rates {
  age: number
  retireAge: number
  /** The super balance now, which cannot be used until 60. */
  superSavings: number
  /** Everything else put away now, which can be used at any time, such as a bank account. */
  savings: number
  /** What a year costs once retired, for the couple when there is a partner; at least one, in order of age. */
  stages: Stage[]
  /** Extras a year on top of spending, now and in retirement, such as holidays, that the plan also gives an answer for; 0 for none. */
  stretch: number
  /** The person's age when the extras stop; null when they go on to the end. */
  stretchToAge: number | null
  /** What a year costs until then; null when it is the same as the first stage. */
  workSpending: number | null
  /** The age the money has to last to, for the younger of a couple. */
  lastAge: number
  /** What an employer pays into super on top of pay. */
  superRate: number
  /** What the person earns now, to compare with the pay needed; empty when not given. */
  incomes: Income[]
  partner: Partner | null
  /** Whether the Age Pension is counted from 67, and as a homeowner or not. */
  agePension: PensionChoice
  /** Null when the home is left out. */
  house: House | null
  /** A bad run being tried on the plan. Never saved. */
  poor?: PoorYears
}

export interface Scenario extends Rec {
  name: string
  inputs: PlanInputs
}

export interface RetirementData {
  version: 1
  scenarios: Scenario[]
  /** None until the person sets them. */
  defaults: RateDefaults[]
}

/** An error whose message is shown to the user as it is. */
export class RetirementError extends Error {}

export function emptyRetirement(): RetirementData {
  return { version: 1, scenarios: [], defaults: [] }
}
