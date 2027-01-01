// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { runsOut } from '../src/retirement/household.ts'
import { payNeeded } from '../src/retirement/plan.ts'
import { poorYears, tryPoorYears } from '../src/retirement/poorYears.ts'
import { PoorYearsTest } from '../src/retirement/PoorYearsTest.tsx'
import type { PlanInputs } from '../src/retirement/types.ts'

afterEach(cleanup)
const plan = (extra: Partial<PlanInputs> = {}): PlanInputs => ({
  age: 40, retireAge: 60, superSavings: 100_000, savings: 200_000, stages: [{ spending: 60_000, toAge: null }], stretch: 0, stretchToAge: null, house: null, workSpending: null,
  savingsRate: 4.5, superGrowth: 6, inflation: 2.5, lastAge: 95, superRate: 12, incomes: [], partner: null, agePension: 'none', ...extra,
})
const superAt = (inputs: PlanInputs, at: number) => {
  let found = 0
  runsOut(inputs, 0, 0, (month, m) => { if (month === at) found = m.supers[0].balance })
  return found
}

describe('a few bad years', () => {
  it('come just before or just after stopping work, and never before now', () => {
    expect(poorYears(plan(), { when: 'after', years: 3, superGrowth: -10 })).toEqual({ from: 240, to: 276, superGrowth: -10 })
    expect(poorYears(plan(), { when: 'before', years: 3, superGrowth: -10 })).toEqual({ from: 204, to: 240, superGrowth: -10 })
    expect(poorYears(plan({ retireAge: 41 }), { when: 'before', years: 3, superGrowth: 0 })).toEqual({ from: 0, to: 12, superGrowth: 0 })
  })
  it('make super fall by that much a year, then grow as before', () => {
    // No inflation or spending, and super locked: the balance is only growth.
    const p = plan({ inflation: 0, savingsRate: 0, superGrowth: 10, stages: [{ spending: 0, toAge: null }], poor: { from: 12, to: 36, superGrowth: -20 } })
    expect(superAt(p, 12)).toBeCloseTo(110_000)
    expect(superAt(p, 36)).toBeCloseTo(110_000 * 0.8 * 0.8)
    expect(superAt(p, 48)).toBeCloseTo(110_000 * 0.8 * 0.8 * 1.1)
  })
  it('stop savings earning interest while they last', () => {
    const p = plan({ inflation: 0, stages: [{ spending: 0, toAge: null }], poor: { from: 0, to: 24, superGrowth: 0 } })
    const seen: number[] = []
    runsOut(p, 0, 0, (month, m) => { if (month % 12 === 0) seen.push(m.savings) })
    expect(seen.slice(0, 3)).toEqual([200_000, 200_000, 200_000])
    expect(seen[3]).toBeGreaterThan(200_000)
  })
  it('make the money run out sooner, the wait longer and the pay needed higher, and worse years do more', () => {
    const pay = payNeeded(plan()) ?? 0
    const mild = tryPoorYears(plan(), pay, { when: 'after', years: 3, superGrowth: -5 })
    const harsh = tryPoorYears(plan(), pay, { when: 'after', years: 5, superGrowth: -20 })
    expect(mild.runsOut).not.toBeNull()
    expect(harsh.runsOut).toBeLessThan(mild.runsOut ?? 0)
    expect(mild.retire).toBeGreaterThan(240)
    expect(harsh.pay).toBeGreaterThan(mild.pay ?? 0)
    expect(mild.pay).toBeGreaterThan(pay)
  })
  it('leave a plan alone when the bad years are as good as the rest', () => {
    const p = plan({ savingsRate: 0 })
    const pay = payNeeded(p) ?? 0
    expect(tryPoorYears(p, pay, { when: 'after', years: 3, superGrowth: 6 })).toEqual({ runsOut: null, retire: expect.any(Number), pay })
  })
  it('says what changes, and only that it lasts when it does', () => {
    const { rerender } = render(<PoorYearsTest inputs={plan()} pay={payNeeded(plan()) ?? 0} />)
    expect(screen.getAllByRole('definition')).toHaveLength(3)
    expect(screen.getAllByRole('definition')[0].textContent).toMatch(/^runs out when you are \d\d/)
    const before = screen.getAllByRole('definition')[2].textContent
    fireEvent.change(screen.getByLabelText('Each year super'), { target: { value: '-20' } })
    expect(screen.getAllByRole('definition')[2].textContent).not.toBe(before)
    rerender(<PoorYearsTest inputs={plan({ retireAge: 42 })} pay={900_000} />)
    fireEvent.change(screen.getByLabelText('When'), { target: { value: 'before' } })
    expect(screen.getByText('Only the 2 years before you stop work are counted.')).toBeTruthy()
    rerender(<PoorYearsTest inputs={plan()} pay={900_000} />)
    expect(screen.getAllByRole('definition').map((d) => d.textContent)).toEqual(['still lasts to 95'])
  })
})
