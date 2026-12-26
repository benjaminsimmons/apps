import { describe, expect, it } from 'vitest'
import { cents, share } from '../src/retirement/format.ts'
import { ledger } from '../src/retirement/ledger.ts'
import { payNeeded, planFor } from '../src/retirement/plan.ts'
import { takeHome, taxOn, taxSteps } from '../src/retirement/tax.ts'
import type { PlanInputs } from '../src/retirement/types.ts'

const plan = (extra: Partial<PlanInputs> = {}): PlanInputs => ({
  age: 45, retireAge: 58, superSavings: 200_000, savings: 50_000, stages: [{ spending: 70_000, toAge: 75 }, { spending: 60_000, toAge: null }], stretch: 10_000, stretchToAge: 70, workSpending: null, savingsRate: 5, superGrowth: 6, inflation: 2.5, lastAge: 95, superRate: 12, incomes: [],
  partner: { age: 43, retireAge: 55, superSavings: 100_000, savings: 5_000, incomes: [{ name: 'Shop', pay: 50_000 }] }, agePension: 'homeowner', house: null, ...extra,
})

describe('the tax steps', () => {
  it('add up to the tax the plans use, at every kind of pay', () => {
    for (const pay of [0, 10_000, 20_000, 30_000, 40_000, 60_000, 100_000, 150_000, 250_000]) {
      const { bands, offset, medicare } = taxSteps(pay)
      expect(bands.reduce((sum, tax) => sum + tax, 0) - offset + medicare, String(pay)).toBeCloseTo(taxOn(pay))
    }
  })
})

describe('year by year', () => {
  const PLANS = [plan(), plan({ partner: null, stretch: 0 }), plan({ inflation: 8 }), plan({ agePension: 'none' }),
    plan({ house: { kind: 'sell', amount: 200_000, age: 70, toAge: null, rate: 0 } }),
    plan({ house: { kind: 'borrow-once', amount: 100_000, age: 70, toAge: null, rate: 4 } }),
    plan({ house: { kind: 'borrow-yearly', amount: 10_000, age: 70, toAge: 80, rate: 4 } })]
  it('every year adds up, and each starts where the last one ended', () => {
    for (const p of PLANS) {
      const years = ledger(p, payNeeded(p) as number)
      expect(years).toHaveLength(p.partner === null ? 50 : 52)
      years.forEach((y, i) => {
        expect(y.difference).toBeCloseTo(0, 4)
        if (i > 0) expect(y.start).toBe(years[i - 1].end)
      })
    }
  })
  it('agrees with the plan it checks', () => {
    for (const p of PLANS) {
      const pay = payNeeded(p) as number
      const years = ledger(p, pay)
      const last = planFor(p, 10_000)?.timeline.at(-1)
      expect(years[0]).toMatchObject({ age: 45, start: p.partner === null ? 250_000 : 355_000 })
      expect(years[0].takeHome).toBeCloseTo(takeHome(pay) + (p.partner === null ? 0 : takeHome(50_000)))
      expect(years[0].spending).toBeCloseTo(70_000 + p.stretch)
      expect(years.at(-1)?.end).toBeCloseTo((last?.supers.reduce((sum, s) => sum + s.balance, last.savings)) as number)
      expect(years.at(-1)?.debt).toBeCloseTo(last?.debt as number)
    }
  })
  it('money from the home is in the year it comes', () => {
    const years = ledger(PLANS[4], payNeeded(PLANS[4]) as number)
    expect(years.filter((y) => y.house > 0).map((y) => [y.age, y.house])).toEqual([[70, 200_000]])
  })
})

it('words: shares and cents', () => {
  expect([0.15, 0.0375, 0.02, 0, -0.000001].map(share)).toEqual(['15%', '3.75%', '2%', '0%', '0%'])
  expect(cents(1_237.7)).toBe('$1,237.70')
})
