import { describe, expect, it } from 'vitest'
import { agePension, type Household } from '../src/retirement/agePension.ts'
import { lasts } from '../src/retirement/household.ts'
import { payNeeded, planFor } from '../src/retirement/plan.ts'
import { takeHome } from '../src/retirement/tax.ts'
import type { PlanInputs } from '../src/retirement/types.ts'

const one = (extra: Partial<Household> = {}): Household => ({ couple: false, eligible: 1, assets: 0, pay: 0, ...extra })
const two = (extra: Partial<Household> = {}): Household => ({ couple: true, eligible: 2, assets: 0, pay: 0, ...extra })
const plan = (extra: Partial<PlanInputs> = {}): PlanInputs => ({
  age: 45, retireAge: 60, superSavings: 200_000, savings: 50_000, stages: [{ spending: 70_000, toAge: null }], stretch: 0, stretchToAge: null, house: null, workSpending: null, savingsRate: 5, superGrowth: 6, inflation: 2.5, lastAge: 95, superRate: 12, incomes: [],
  partner: { age: 47, retireAge: 60, superSavings: 150_000, savings: 0, incomes: [{ name: 'Shop', pay: 50_000 }] }, agePension: 'homeowner', ...extra,
})

// The full rates and cut-off points on the Services Australia website from 20 September 2026.
describe('the published rates', () => {
  it('full rate, for one person, a couple, and a couple with one old enough', () => {
    expect(agePension('homeowner', one())).toBeCloseTo(1_237.7 * 26)
    expect(agePension('homeowner', two())).toBeCloseTo(1_866 * 26)
    expect(agePension('homeowner', two({ eligible: 1 }))).toBeCloseTo(933 * 26)
  })
  it('assets test: nothing from the published cut-off, and something just below it', () => {
    for (const [home, at, cutOff] of [['homeowner', one, 745_750], ['non-homeowner', one, 1_012_750], ['homeowner', two, 1_121_000], ['non-homeowner', two, 1_388_000]] as const) {
      expect(agePension(home, at({ assets: cutOff }))).toBe(0)
      expect(agePension(home, at({ assets: cutOff - 5_000 }))).toBeGreaterThan(0)
    }
  })
  it('income test: nothing from the published cut-off, and something just below it', () => {
    for (const [at, cutOff] of [[one, 2_701.4], [two, 4_128]] as const) {
      expect(agePension('homeowner', at({ pay: cutOff * 26 }))).toBeCloseTo(0)
      expect(agePension('homeowner', at({ pay: (cutOff - 10) * 26 }))).toBeGreaterThan(50)
    }
  })
  it('deeming: savings count as income, and the test that gives less decides', () => {
    // $300,000 is under the assets limit; it is taken to earn 1.75% of $66,800 and 3.75% of the rest.
    const deemed = 66_800 * 0.0175 + 233_200 * 0.0375
    expect(agePension('homeowner', one({ assets: 300_000 }))).toBeCloseTo((1_237.7 - (deemed / 26 - 226) * 0.5) * 26)
    expect(agePension('homeowner', one({ assets: 700_000 }))).toBeCloseTo((1_237.7 - 367 * 3) * 26)
  })
  it('none: left out, or nobody old enough', () => {
    expect(agePension('none', one())).toBe(0)
    expect(agePension('homeowner', two({ eligible: 0 }))).toBe(0)
  })
})

describe('a plan with the Age Pension', () => {
  it('adds up: someone with nothing at 67 can spend the full pension and no more', () => {
    const p = (spending: number) => plan({ age: 66, retireAge: 67, superSavings: 0, savings: 0, superRate: 0, partner: null, workSpending: 40_000, stages: [{ spending, toAge: null }] })
    const pay = 60_000
    expect(takeHome(pay)).toBeGreaterThan(40_000)
    expect(lasts({ ...p(1_237.7 * 26), workSpending: takeHome(pay) }, pay, 12)).toBe(true)
    expect(lasts({ ...p(1_237.7 * 26 + 100), workSpending: takeHome(pay) }, pay, 12)).toBe(false)
  })
  it('lowers the pay needed, more so without a home, and never below what is needed before 67', () => {
    const [none, owner, renter] = (['none', 'homeowner', 'non-homeowner'] as const).map((agePension) => payNeeded(plan({ agePension })) as number)
    expect(none).toBe(85_400)
    expect(owner).toBeLessThan(none)
    expect(renter).toBeLessThanOrEqual(owner)
    expect(payNeeded(plan({ lastAge: 62 }))).toBe(payNeeded(plan({ lastAge: 62, agePension: 'none' })))
  })
  it('more pay never stops a plan working, so the lowest pay found is the lowest', () => {
    for (const p of [plan(), plan({ stages: [{ spending: 100_000, toAge: null }] }), plan({ retireAge: 70, partner: null, superSavings: 0, savings: 0 }), plan({ age: 66, retireAge: 72, superSavings: 300_000, stages: [{ spending: 70_000, toAge: null }] })]) {
      const need = payNeeded(p) as number
      const stop = (p.retireAge - p.age) * 12
      for (let pay = 0; pay <= 400_000; pay += 2_500) expect(lasts(p, pay, stop), String(pay)).toBe(pay >= need)
    }
  })
  it('timeline: starts once, when it is first paid, and rises as savings are spent', () => {
    const rows = planFor(plan({ stages: [{ spending: 90_000, toAge: 85 }, { spending: 70_000, toAge: null }] }), 10_000)?.timeline ?? []
    const starts = rows.filter((r) => r.events.includes('Age Pension starts'))
    expect(starts).toHaveLength(1)
    expect(starts[0].month / 12 + 47).toBeGreaterThanOrEqual(67)
    expect(starts[0].pension).toBeGreaterThan(0)
    expect(rows[rows.length - 1].pension).toBeGreaterThan(starts[0].pension)
  })
})
