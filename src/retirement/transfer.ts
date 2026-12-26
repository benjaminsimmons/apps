import type { House, RetirementData, Partner, PlanInputs, RateDefaults, Scenario, Stage } from './types.ts'
import { RetirementError } from './types.ts'
import { live, mergeRecords, touch } from '../shared/records.ts'
import { HOUSE_KINDS, problemWith, ratesFit, START_RATES } from './form.ts'
import { houseText, spendingText } from './format.ts'
import { totalPay, workingSpending } from './household.ts'
import { payNeeded, planFor, withoutExtras } from './plan.ts'

export const BAD_BACKUP = 'This file is not a Retirement planner backup.'

const NUMBERS: Exclude<keyof PlanInputs, 'stages' | 'stretchToAge' | 'workSpending' | 'incomes' | 'partner' | 'agePension' | 'house'>[] = ['age', 'retireAge', 'superSavings', 'savings', 'stretch', 'savingsRate', 'superGrowth', 'inflation', 'lastAge', 'superRate']
const PARTNER_NUMBERS: Exclude<keyof Partner, 'incomes'>[] = ['age', 'retireAge', 'superSavings', 'savings']
const isAmount = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0
const hasAmounts = (value: unknown, keys: string[]) => typeof value === 'object' && value !== null && keys.every((key) => isAmount((value as Record<string, unknown>)[key]))

const areIncomes = (value: unknown) => Array.isArray(value) && value.every((i) => hasAmounts(i, ['pay']) && typeof (i as { name?: unknown }).name === 'string')
const isPartner = (value: unknown) => hasAmounts(value, PARTNER_NUMBERS) && areIncomes((value as Partner).incomes)

const isHouse = (value: unknown) => hasAmounts(value, ['amount', 'age', 'rate']) && HOUSE_KINDS.includes((value as House).kind) && ((value as House).toAge === null || isAmount((value as House).toAge))

/** At least one, and only the last runs to the end. */
const areStages = (value: unknown): value is Stage[] => Array.isArray(value) && value.length > 0
  && value.every((s, i) => hasAmounts(s, ['spending']) && (i === value.length - 1 ? s.toAge === null : isAmount(s.toAge)))

function isInputs(value: unknown): value is PlanInputs {
  if (!hasAmounts(value, NUMBERS)) return false
  const p = value as Record<string, unknown>
  return areStages(p.stages) && (p.stretchToAge === null || isAmount(p.stretchToAge)) && (p.workSpending === null || isAmount(p.workSpending)) && areIncomes(p.incomes) && (p.partner === null || isPartner(p.partner)) && (p.house === null || isHouse(p.house)) && problemWith(value as PlanInputs) === ''
}

/**
 * A scenario as it is kept now. Before, one growth rate, after inflation, stood for both savings and super: a rate the
 * person had typed is kept as the interest on their savings, and the rest start where a new plan does. Spending in
 * retirement was one amount, which is now a single stage. The Age Pension was left out; it is now counted, with the lower
 * limit of someone who owns their home, and the answer without it is always shown too. Extras used to go on to the end, and the home was left out.
 */
function upToDate(scenario: unknown): unknown {
  const inputs = (scenario as { inputs?: Record<string, unknown> } | null)?.inputs
  if (typeof inputs !== 'object' || inputs === null) return scenario
  const { growth, spending, ...rest } = inputs
  const rates = growth === undefined ? {} : { ...START_RATES, ...(growth === 3.5 ? {} : { savingsRate: growth }) }
  const stages = spending === undefined ? {} : { stages: [{ spending, toAge: null }] }
  return { ...(scenario as object), inputs: { ...rates, ...stages, ...rest, agePension: rest.agePension ?? 'homeowner', stretchToAge: rest.stretchToAge ?? null, house: rest.house ?? null } }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false
  const r = value as Record<string, unknown>
  return typeof r.id === 'string' && typeof r.updatedAt === 'string' && (r.deleted === undefined || typeof r.deleted === 'boolean')
}

const isScenario = (value: unknown): value is Scenario => isRecord(value) && typeof value.name === 'string' && isInputs(value.inputs)
const isDefaults = (value: unknown): value is RateDefaults => isRecord(value) && hasAmounts(value, ['savingsRate', 'superGrowth', 'inflation']) && ratesFit(value as unknown as RateDefaults)

export function exportJson(data: RetirementData): string {
  return JSON.stringify(data, null, 2)
}

export function parseJson(text: string): RetirementData {
  let found: unknown
  try {
    found = JSON.parse(text)
  } catch {
    throw new RetirementError(BAD_BACKUP)
  }
  const data = (typeof found === 'object' && found !== null ? found : {}) as Record<string, unknown>
  if (data.version !== 1 || !Array.isArray(data.scenarios)) throw new RetirementError(BAD_BACKUP)
  const scenarios = data.scenarios.map(upToDate)
  // Files from before the person could set defaults have none.
  const defaults = data.defaults ?? []
  if (!scenarios.every(isScenario) || !Array.isArray(defaults) || !defaults.every(isDefaults)) throw new RetirementError(BAD_BACKUP)
  return { version: 1, scenarios, defaults }
}

export function mergeData(mine: RetirementData, theirs: RetirementData): RetirementData {
  return { version: 1, scenarios: mergeRecords(mine.scenarios, theirs.scenarios), defaults: mergeRecords(mine.defaults, theirs.defaults) }
}

/** The data with everything in the backup back as it was; what is not in the backup is kept. */
export function restoreData(mine: RetirementData, backup: RetirementData, now: Date): RetirementData {
  return mergeData({ version: 1, scenarios: backup.scenarios.map((s) => touch(s, now)), defaults: backup.defaults.map((d) => touch(d, now)) }, mine)
}

/** A cell, quoted when it has to be; a name a spreadsheet would run as a formula gets a ' in front. */
function cell(value: string | number): string {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? "'" + value : String(value)
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
}

const HEADINGS = [
  'Scenario', 'Age', 'Retirement age', 'Super now', 'Other savings now', 'Spending a year until retirement', 'Spending in retirement', 'Extras a year', 'Extras until age',
  'Interest on savings (%)', 'Super growth (%)', 'Inflation (%)', 'Money lasts to age', 'Employer super (%)', 'Your pay now before tax', 'Partner age', 'Partner stops work at', 'Partner super now', 'Partner other savings now', 'Partner pay before tax', 'Age Pension', 'Money from house',
  'Pay needed before tax', 'Pay needed with extras', 'Pay needed without Age Pension', 'Pay needed without house money', 'Take-home pay', 'Partner take-home pay', 'Saved from pay a year', 'Super added a year',
]

const PENSION_WORDS = { homeowner: 'Counted as homeowner', 'non-homeowner': 'Counted as non-homeowner', none: 'Left out' }

/** Every scenario with its answer, one row each, for a spreadsheet. */
export function exportCsv(data: RetirementData): string {
  const rows = live(data.scenarios).map(({ name, inputs: p }) => {
    const base = withoutExtras(p)
    const plan = planFor(base, 10_000)
    const stretchPay = p.stretch > 0 ? payNeeded(p) : null
    const partner = p.partner === null ? ['', '', '', '', ''] : [p.partner.age, p.partner.retireAge, p.partner.superSavings, p.partner.savings, totalPay(p.partner.incomes)]
    const answer = plan === null ? ['', '', '', '', '', '', '', ''] : [plan.pay, stretchPay ?? '', payNeeded({ ...base, agePension: 'none' }) ?? '', p.house === null ? '' : payNeeded({ ...base, house: null }) ?? '', ...[plan.takeHome, plan.partnerTakeHome, plan.saving, plan.superEachYear].map(Math.round)]
    return [name, p.age, p.retireAge, p.superSavings, p.savings, workingSpending(p), spendingText(p.stages), p.stretch, p.stretchToAge ?? '', p.savingsRate, p.superGrowth, p.inflation, p.lastAge, p.superRate, totalPay(p.incomes), ...partner, PENSION_WORDS[p.agePension], p.house === null ? '' : houseText(p.house), ...answer]
  })
  return [HEADINGS, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n'
}
