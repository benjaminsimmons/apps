import { PENSION_CHOICES, type PensionChoice } from './agePension.ts'
import type { House, HouseKind, Income, Partner, PlanInputs, Rates } from './types.ts'

/** The form's boxes as typed. */
export interface PlanBoxes {
  age: string
  retireAge: string
  superSavings: string
  savings: string
  stretch: string
  stretchToAge: string
  workSpending: string
  savingsRate: string
  superGrowth: string
  inflation: string
  lastAge: string
  superRate: string
  partnerAge: string
  partnerRetireAge: string
  partnerSuper: string
  partnerSavings: string
  houseAmount: string
  houseAge: string
  houseToAge: string
  houseRate: string
}

export interface StageFields {
  spending: string
  /** Empty for the last stage. */
  toAge: string
}

export interface IncomeFields {
  name: string
  pay: string
}

export interface PlanFields extends PlanBoxes {
  /** True when a spouse or partner is counted. */
  partner: boolean
  agePension: PensionChoice
  house: HouseKind | 'none'
  stages: StageFields[]
  incomes: IncomeFields[]
  partnerIncomes: IncomeFields[]
}

/** Where the rates start until the person sets their own; also used for scenarios saved before there were three. */
export const START_RATES: Rates = { savingsRate: 4.5, superGrowth: 6, inflation: 2.5 }

const NO_PARTNER = { partner: false, partnerAge: '', partnerRetireAge: '60', partnerSuper: '', partnerSavings: '', partnerIncomes: [{ name: '', pay: '' }] }

/** What the government's Home Equity Access Scheme charged in December 2026. */
const LOAN_RATE = '3.95'
const NO_HOUSE = { house: 'none' as const, houseAmount: '', houseAge: '', houseToAge: '', houseRate: LOAN_RATE }
export const HOUSE_KINDS: HouseKind[] = ['sell', 'borrow-once', 'borrow-yearly']

export type RateFields = Record<keyof Rates, string>

export function rateFields(rates: Rates): RateFields {
  return { savingsRate: String(rates.savingsRate), superGrowth: String(rates.superGrowth), inflation: String(rates.inflation) }
}

export const NEW_FIELDS: PlanFields = {
  age: '', retireAge: '60', superSavings: '', savings: '', stages: [{ spending: '', toAge: '' }], stretch: '', stretchToAge: '', workSpending: '', ...rateFields(START_RATES), lastAge: '95', superRate: '12', incomes: [{ name: '', pay: '' }], agePension: 'homeowner', ...NO_PARTNER, ...NO_HOUSE,
}

const written = (n: number) => n.toLocaleString('en-AU', { maximumFractionDigits: 2 })
const orEmpty = (n: number) => (n === 0 ? '' : written(n))

/** At least one row, so there is always a box to type in. */
const incomeFields = (incomes: Income[]) => (incomes.length === 0 ? [{ name: '', pay: '' }] : incomes.map((i) => ({ name: i.name, pay: written(i.pay) })))

export function fieldsFrom(inputs: PlanInputs): PlanFields {
  const p = inputs.partner
  const h = inputs.house
  return {
    age: String(inputs.age), retireAge: String(inputs.retireAge), superSavings: orEmpty(inputs.superSavings), savings: orEmpty(inputs.savings),
    stages: inputs.stages.map((s) => ({ spending: written(s.spending), toAge: s.toAge === null ? '' : String(s.toAge) })), stretch: orEmpty(inputs.stretch), stretchToAge: inputs.stretchToAge === null ? '' : String(inputs.stretchToAge), workSpending: inputs.workSpending === null ? '' : written(inputs.workSpending),
    ...rateFields(inputs), lastAge: String(inputs.lastAge), superRate: String(inputs.superRate), incomes: incomeFields(inputs.incomes), agePension: inputs.agePension,
    ...(p === null ? NO_PARTNER : {
      partner: true, partnerAge: String(p.age), partnerRetireAge: String(p.retireAge), partnerSuper: orEmpty(p.superSavings), partnerSavings: orEmpty(p.savings), partnerIncomes: incomeFields(p.incomes),
    }),
    ...(h === null ? NO_HOUSE : { house: h.kind, houseAmount: written(h.amount), houseAge: String(h.age), houseToAge: h.toAge === null ? '' : String(h.toAge), houseRate: h.kind === 'sell' ? LOAN_RATE : String(h.rate) }),
  }
}

/** The number in a box such as `$60,000`, `60 000` or `3.5%`; null when it is not one, or is below 0. */
export function amount(text: string): number | null {
  const plain = text.replace(/[$,%\s]/g, '')
  return /^\d+(\.\d+)?$|^\.\d+$/.test(plain) ? Number(plain) : null
}

export function ratesFit(r: Rates): boolean {
  return Math.min(r.savingsRate, r.superGrowth, r.inflation) >= 0 && Math.max(r.savingsRate, r.superGrowth, r.inflation) <= 15
}

/** The rates typed in Settings, or null when one is not a number from 0 to 15. */
export function readRates(f: RateFields): Rates | null {
  const [savingsRate, superGrowth, inflation] = [f.savingsRate, f.superGrowth, f.inflation].map(amount)
  if (savingsRate === null || superGrowth === null || inflation === null) return null
  const rates = { savingsRate, superGrowth, inflation }
  return ratesFit(rates) ? rates : null
}

const isAge = (n: number) => Number.isInteger(n) && n >= 15 && n <= 99

function houseProblem(h: House, age: number): string {
  const later = (n: number, than: number) => Number.isInteger(n) && n > than && n <= 120
  if (h.amount <= 0) return 'Enter how much money comes from your house.'
  if (!later(h.age, age)) return 'The age you get money from your house needs to be a whole age above your age now, up to 120.'
  if (h.toAge !== null && !later(h.toAge, h.age)) return 'The age you stop borrowing needs to be a whole age above the age you start, up to 120.'
  return h.rate > 20 ? 'Interest on the loan can be up to 20%.' : ''
}

/** What is wrong with a plan's numbers, or '' when nothing is. Also used on files that are restored. */
export function problemWith(p: PlanInputs): string {
  if (!isAge(p.age)) return 'Enter your age in whole years, from 15 to 99.'
  if (!Number.isInteger(p.retireAge) || p.retireAge <= p.age) return 'Your retirement age needs to be above your age now.'
  if (!Number.isInteger(p.lastAge) || p.lastAge <= p.retireAge || p.lastAge > 120) return 'The age your money lasts to needs to be above your retirement age, up to 120.'
  if (p.stages.some((s) => s.spending <= 0)) return 'Enter what you plan to spend a year.'
  const ages = p.stages.slice(0, -1).map((s) => s.toAge ?? 0)
  if (ages.some((age, i) => !Number.isInteger(age) || age > 120 || age <= (i === 0 ? p.age : ages[i - 1]))) return 'Give each change in spending a whole age that is above the one before it.'
  if (p.stretchToAge !== null && (!Number.isInteger(p.stretchToAge) || p.stretchToAge <= p.age || p.stretchToAge > 120)) return 'The age your extras stop needs to be a whole age above your age now, up to 120.'
  if (!ratesFit(p)) return 'Interest, super growth and inflation can each be up to 15%.'
  if (!PENSION_CHOICES.includes(p.agePension)) return 'Choose whether to count the Age Pension.'
  if (p.superRate > 30) return 'Employer super can be up to 30%.'
  if (p.partner !== null && !isAge(p.partner.age)) return 'Enter your partner\'s age in whole years, from 15 to 99.'
  if (p.partner !== null && !isAge(p.partner.retireAge)) return 'Enter the age your partner stops work in whole years, from 15 to 99.'
  return p.house === null ? '' : houseProblem(p.house, p.age)
}

/** The plan in the form; or what to fix; or neither while the main boxes are still empty. */
export function readFields(f: PlanFields): { inputs: PlanInputs | null; problem: string } {
  const needed = [f.age, f.retireAge, ...f.stages.flatMap((s, i) => (i === f.stages.length - 1 ? [s.spending] : [s.spending, s.toAge])), ...(f.partner ? [f.partnerAge, f.partnerRetireAge] : []),
    ...(f.house === 'none' ? [] : [f.houseAmount, f.houseAge]), ...(f.house === 'none' || f.house === 'sell' ? [] : [f.houseRate])]
  if (needed.some((text) => text.trim() === '')) return { inputs: null, problem: '' }
  let wrong = false
  const read = (text: string): number => {
    const n = amount(text)
    if (n === null) wrong = true
    return n ?? 0
  }
  const optional = (text: string) => (text.trim() === '' ? 0 : read(text))
  // A row with no amount is one not filled in yet.
  const incomes = (rows: IncomeFields[]) => rows.filter((r) => r.pay.trim() !== '').map((r) => ({ name: r.name.trim(), pay: read(r.pay) }))
  const partner: Partner | null = !f.partner ? null : {
    age: read(f.partnerAge), retireAge: read(f.partnerRetireAge), superSavings: optional(f.partnerSuper), savings: optional(f.partnerSavings), incomes: incomes(f.partnerIncomes),
  }
  const house: House | null = f.house === 'none' ? null : {
    kind: f.house, amount: read(f.houseAmount), age: read(f.houseAge), toAge: f.house !== 'borrow-yearly' || f.houseToAge.trim() === '' ? null : read(f.houseToAge), rate: f.house === 'sell' ? 0 : read(f.houseRate),
  }
  const inputs: PlanInputs = {
    age: read(f.age), retireAge: read(f.retireAge), superSavings: optional(f.superSavings), savings: optional(f.savings), 
    stages: f.stages.map((s, i) => ({ spending: read(s.spending), toAge: i === f.stages.length - 1 ? null : read(s.toAge) })),
    stretch: optional(f.stretch), stretchToAge: f.stretch.trim() === '' || f.stretchToAge.trim() === '' ? null : read(f.stretchToAge), workSpending: f.workSpending.trim() === '' ? null : read(f.workSpending),
    savingsRate: optional(f.savingsRate), superGrowth: optional(f.superGrowth), inflation: optional(f.inflation), lastAge: read(f.lastAge), superRate: optional(f.superRate), incomes: incomes(f.incomes), partner, agePension: f.agePension, house,
  }
  const problem = wrong ? 'Use numbers only, for example 60,000.' : problemWith(inputs)
  return { inputs: problem === '' ? inputs : null, problem }
}
