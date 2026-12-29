import { describe, expect, it } from 'vitest'
import { houseText } from '../src/retirement/format.ts'
import { fieldsFrom, NEW_FIELDS, readFields } from '../src/retirement/form.ts'
import { runsOut } from '../src/retirement/household.ts'
import { payNeeded, planFor } from '../src/retirement/plan.ts'
import { exportJson, exportCsv, parseJson } from '../src/retirement/transfer.ts'
import { superAdded, takeHome } from '../src/retirement/tax.ts'
import type { House, PlanInputs } from '../src/retirement/types.ts'

const plan = (house: House | null, extra: Partial<PlanInputs> = {}): PlanInputs => ({
  age: 40, retireAge: 60, superSavings: 0, savings: 200_000, stages: [{ spending: 60_000, toAge: null }], stretch: 0, stretchToAge: null, workSpending: null, savingsRate: 0, superGrowth: 0, inflation: 0, lastAge: 95, superRate: 12, incomes: [], partner: null, agePension: 'none', house, ...extra,
})
const sell: House = { kind: 'sell', amount: 300_000, age: 70, toAge: null, rate: 0 }
const once: House = { kind: 'borrow-once', amount: 100_000, age: 70, toAge: null, rate: 4 }
const yearly: House = { kind: 'borrow-yearly', amount: 12_000, age: 70, toAge: 80, rate: 4 }
const ALL = [sell, once, yearly]

describe('money from the home', () => {
  it('adds up: with no growth, each kind saves its own total from pay, and no more', () => {
    for (const [house, total] of [[sell, 300_000], [once, 100_000], [yearly, 120_000], [{ ...yearly, toAge: null }, 300_000]] as const) {
      const left = (pay: number) => 200_000 + total + 20 * (takeHome(pay) + superAdded(pay, 12) - 60_000) - 35 * 60_000
      const pay = payNeeded(plan(house)) as number
      expect(left(pay)).toBeGreaterThan(-1)
      expect(left(pay - 100)).toBeLessThan(0)
    }
  })
  it('timing: it cannot pay for years before it comes, and does nothing after the plan ends', () => {
    // $2 million at 90 leaves everything up to 90 to be paid for from pay.
    expect(payNeeded(plan({ ...sell, amount: 2_000_000, age: 90 }))).toBe(payNeeded(plan(null, { lastAge: 90 })))
    expect(payNeeded(plan({ ...sell, age: 100 }))).toBe(payNeeded(plan(null)))
  })
  it('owed: grows with interest, a month at a time, and nothing is owed after selling', () => {
    const owed = (house: House, extra: Partial<PlanInputs> = {}) => planFor(plan(house, extra), 10_000)?.timeline.at(-1)?.debt as number
    const month = 1.04 ** (1 / 12)
    expect(owed(once)).toBeCloseTo(100_000 * 1.04 ** 25, 0)
    expect(owed(yearly)).toBeCloseTo((1_000 * month * (month ** 120 - 1)) / (month - 1) * 1.04 ** 15, 0)
    expect(owed(sell)).toBe(0)
    // In today's dollars, interest at the rate prices rise leaves the debt as it was.
    expect(owed(once, { inflation: 4 })).toBeCloseTo(100_000, 0)
  })
  it('Age Pension: money kept from selling lowers it', () => {
    const pay = payNeeded(plan(null, { agePension: 'homeowner' })) as number
    const at85 = (house: House | null) => { let found = 0; runsOut(plan(house, { agePension: 'homeowner' }), pay, 240, (month, moment) => { if (month === 45 * 12) found = moment.pension }); return found }
    expect(at85(sell)).toBeLessThan(at85(null))
  })
  it('timeline: says when it comes, starts and stops', () => {
    const events = (house: House) => planFor(plan(house), 10_000)?.timeline.slice(2, -1).map((r) => [40 + r.month / 12, ...r.events])
    expect(events(sell)).toEqual([[70, 'You sell your house and keep $300,000']])
    expect(events(once)).toEqual([[70, 'You borrow $100,000 against your house']])
    expect(events(yearly)).toEqual([[70, 'You start borrowing $12,000 a year against your house'], [80, 'You stop borrowing against your house']])
  })
  it('words', () => {
    expect(ALL.map(houseText)).toEqual(['$300,000 from selling your house at 70', '$100,000 borrowed against your house at 70', '$12,000 a year borrowed against your house from 70 until 80'])
  })
})

describe('the form and the file', () => {
  const saved = (house: unknown) => ({ version: 1, scenarios: [{ id: 'a', updatedAt: '2026-12-26T00:00:00.000Z', name: 'Home', inputs: { ...plan(null), house } }], defaults: [] })
  it('back: each kind fills the form and reads back the same', () => {
    for (const house of ALL) expect(readFields(fieldsFrom(plan(house))).inputs).toEqual(plan(house))
  })
  it('waits for the boxes it needs, then says what is wrong', () => {
    const typed = (extra: Partial<typeof NEW_FIELDS>) => readFields({ ...NEW_FIELDS, age: '40', stages: [{ spending: '60000', toAge: '' }], house: 'borrow-yearly', houseAmount: '10,000', houseAge: '70', ...extra })
    expect(typed({}).inputs?.house).toEqual({ kind: 'borrow-yearly', amount: 10_000, age: 70, toAge: null, rate: 3.95 })
    for (const empty of [{ houseAmount: '' }, { houseAge: '' }, { houseRate: '' }]) expect(typed(empty)).toEqual({ inputs: null, problem: '' })
    expect(typed({ houseAmount: '0' }).problem).toContain('how much money')
    expect(typed({ houseAge: '40' }).problem).toContain('above your age now')
    expect(typed({ houseToAge: '70' }).problem).toContain('stop borrowing')
    expect(typed({ houseRate: '21' }).problem).toContain('up to 20%')
  })
  it('file: keeps each kind, leaves the home out of older scenarios, and refuses one it does not know', () => {
    for (const house of ALL) expect(parseJson(exportJson(parseJson(JSON.stringify(saved(house))))).scenarios[0].inputs.house).toEqual(house)
    expect(parseJson(JSON.stringify(saved(undefined))).scenarios[0].inputs.house).toBeNull()
    expect(() => parseJson(JSON.stringify(saved({ ...sell, kind: 'rent' })))).toThrow('not a Retirement planner backup')
  })
  it('spreadsheet: says what is counted, and the pay without it', () => {
    const row = exportCsv(parseJson(JSON.stringify(saved(once)))).split('\r\n')[1]
    expect(row).toContain('"$100,000 borrowed against your house at 70",' + payNeeded(plan(once)) + ',')
    expect(row).toContain(',' + payNeeded(plan(null)) + ',')
  })
})
