import type { BudgetData, Partner, PlanInputs, Scenario } from './types.ts'
import { BudgetError } from './types.ts'
import { live, mergeRecords, touch } from '../shared/records.ts'
import { problemWith, START_RATES } from './form.ts'
import { totalPay } from './household.ts'
import { payNeeded, planFor, withStretch } from './plan.ts'

export const BAD_BACKUP = 'This file is not a Budget planner backup.'

const NUMBERS: Exclude<keyof PlanInputs, 'workSpending' | 'incomes' | 'partner'>[] = ['age', 'retireAge', 'superSavings', 'savings', 'spending', 'stretch', 'savingsRate', 'superGrowth', 'inflation', 'lastAge', 'superRate']
const PARTNER_NUMBERS: Exclude<keyof Partner, 'incomes'>[] = ['age', 'retireAge', 'superSavings', 'savings']
const isAmount = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0
const hasAmounts = (value: unknown, keys: string[]) => typeof value === 'object' && value !== null && keys.every((key) => isAmount((value as Record<string, unknown>)[key]))

const areIncomes = (value: unknown) => Array.isArray(value) && value.every((i) => hasAmounts(i, ['pay']) && typeof (i as { name?: unknown }).name === 'string')
const isPartner = (value: unknown) => hasAmounts(value, PARTNER_NUMBERS) && areIncomes((value as Partner).incomes)

function isInputs(value: unknown): value is PlanInputs {
  if (!hasAmounts(value, NUMBERS)) return false
  const p = value as Record<string, unknown>
  return (p.workSpending === null || isAmount(p.workSpending)) && areIncomes(p.incomes) && (p.partner === null || isPartner(p.partner)) && problemWith(value as PlanInputs) === ''
}

/**
 * A scenario saved when one growth rate, after inflation, stood for both savings and super. A rate the person had typed
 * is kept as the interest on their savings; the rest start where a new plan does.
 */
function withRates(scenario: unknown): unknown {
  const inputs = (scenario as { inputs?: Record<string, unknown> } | null)?.inputs
  if (typeof inputs !== 'object' || inputs === null || !('growth' in inputs)) return scenario
  const { growth, ...rest } = inputs
  return { ...(scenario as object), inputs: { ...START_RATES, ...(growth === 3.5 ? {} : { savingsRate: growth }), ...rest } }
}

function isScenario(value: unknown): value is Scenario {
  if (typeof value !== 'object' || value === null) return false
  const s = value as Record<string, unknown>
  return typeof s.id === 'string' && typeof s.name === 'string' && typeof s.updatedAt === 'string'
    && (s.deleted === undefined || typeof s.deleted === 'boolean') && isInputs(s.inputs)
}

export function exportJson(data: BudgetData): string {
  return JSON.stringify(data, null, 2)
}

export function parseJson(text: string): BudgetData {
  let found: unknown
  try {
    found = JSON.parse(text)
  } catch {
    throw new BudgetError(BAD_BACKUP)
  }
  const data = (typeof found === 'object' && found !== null ? found : {}) as Record<string, unknown>
  if (data.version !== 1 || !Array.isArray(data.scenarios)) throw new BudgetError(BAD_BACKUP)
  const scenarios = data.scenarios.map(withRates)
  if (!scenarios.every(isScenario)) throw new BudgetError(BAD_BACKUP)
  return { version: 1, scenarios }
}

export function mergeData(mine: BudgetData, theirs: BudgetData): BudgetData {
  return { version: 1, scenarios: mergeRecords(mine.scenarios, theirs.scenarios) }
}

/** The data with everything in the backup back as it was; what is not in the backup is kept. */
export function restoreData(mine: BudgetData, backup: BudgetData, now: Date): BudgetData {
  return mergeData({ version: 1, scenarios: backup.scenarios.map((s) => touch(s, now)) }, mine)
}

/** A cell, quoted when it has to be; a name a spreadsheet would run as a formula gets a ' in front. */
function cell(value: string | number): string {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? "'" + value : String(value)
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
}

const HEADINGS = [
  'Scenario', 'Age', 'Retirement age', 'Super now', 'Other savings now', 'Spending a year in retirement', 'Extras a year', 'Spending a year until then',
  'Interest on savings (%)', 'Super growth (%)', 'Inflation (%)', 'Money lasts to age', 'Employer super (%)', 'Your pay now before tax', 'Partner age', 'Partner stops work at', 'Partner super now', 'Partner other savings now', 'Partner pay before tax',
  'Pay needed before tax', 'Pay needed with extras', 'Take-home pay', 'Partner take-home pay', 'Saved from pay a year', 'Super added a year',
]

/** Every scenario with its answer, one row each, for a spreadsheet. */
export function exportCsv(data: BudgetData): string {
  const rows = live(data.scenarios).map(({ name, inputs: p }) => {
    const plan = planFor(p, 10_000)
    const stretchPay = p.stretch > 0 ? payNeeded(withStretch(p)) : null
    const partner = p.partner === null ? ['', '', '', '', ''] : [p.partner.age, p.partner.retireAge, p.partner.superSavings, p.partner.savings, totalPay(p.partner.incomes)]
    const answer = plan === null ? ['', '', '', '', '', ''] : [plan.pay, stretchPay ?? '', ...[plan.takeHome, plan.partnerTakeHome, plan.saving, plan.superEachYear].map(Math.round)]
    return [name, p.age, p.retireAge, p.superSavings, p.savings, p.spending, p.stretch, p.workSpending ?? p.spending, p.savingsRate, p.superGrowth, p.inflation, p.lastAge, p.superRate, totalPay(p.incomes), ...partner, ...answer]
  })
  return [HEADINGS, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n'
}
