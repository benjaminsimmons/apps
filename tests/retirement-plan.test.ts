import { describe, expect, it } from 'vitest'
import { ageText, bandAge, compared, dollars, span, spendingText } from '../src/retirement/format.ts'
import { amount, fieldsFrom, NEW_FIELDS, readFields } from '../src/retirement/form.ts'
import { growthNow, runsOut } from '../src/retirement/household.ts'
import { monthsToRetire, payNeeded, planFor, extrasCost, extrasFromSuper, withoutExtras } from '../src/retirement/plan.ts'
import { superAdded, takeHome, taxOn, taxOnInterest } from '../src/retirement/tax.ts'
import type { Partner, PlanInputs } from '../src/retirement/types.ts'

const flat = (spending: number) => [{ spending, toAge: null }]
const plan = (extra: Partial<PlanInputs> = {}): PlanInputs => ({
  age: 40, retireAge: 60, superSavings: 0, savings: 200_000, stages: flat(60_000), stretch: 0, stretchToAge: null, house: null, workSpending: null, savingsRate: 4.5, superGrowth: 6, inflation: 2.5, lastAge: 95, superRate: 12, incomes: [], partner: null, agePension: 'none', ...extra,
})
const FLAT = { savingsRate: 0, superGrowth: 0, inflation: 0 }
const partner = (extra: Partial<Partner> = {}): Partner => ({ age: 38, retireAge: 60, superSavings: 80_000, savings: 10_000, incomes: [{ name: 'Shop', pay: 30_000 }, { name: 'School', pay: 25_000 }], ...extra })

/** With no growth a plan is only adding up. This is what is left at the end, and at 60, by hand, for one person who stops at or before 60. */
function addUp(p: PlanInputs, pay: number) {
  const years = p.retireAge - p.age
  const usable = p.savings + years * (takeHome(pay) - (p.workSpending ?? p.stages[0].spending))
  const inSuper = p.superSavings + years * superAdded(pay, p.superRate)
  return { left: usable + inSuper - (p.lastAge - p.retireAge) * p.stages[0].spending, at60: usable - (60 - p.retireAge) * p.stages[0].spending }
}

describe('tax for 2026–27', () => {
  it('income-tax: matches the published tax at the top of each band, with the Medicare levy', () => {
    expect(taxOn(18_200)).toBe(0)
    expect(taxOn(22_866)).toBeCloseTo(0, 0)
    expect(taxOn(45_000)).toBeCloseTo(4_020 - 325 + 900)
    expect(taxOn(135_000)).toBeCloseTo(31_020 + 2_700)
    expect(taxOn(190_000)).toBeCloseTo(51_370 + 3_800)
    expect(taxOn(200_000)).toBeCloseTo(55_870 + 4_000)
  })
  it('medicare: phases in, and is the full 2% from about $35,014', () => {
    expect(taxOn(28_011)).toBeCloseTo((28_011 - 18_200) * 0.15 - 700)
    expect(taxOn(35_014) - ((35_014 - 18_200) * 0.15 - 700)).toBeCloseTo(700.3, 0)
  })
  it('take-home always rises with pay', () => {
    for (let pay = 0; pay < 300_000; pay += 500) expect(takeHome(pay + 500)).toBeGreaterThan(takeHome(pay))
  })
  it('super: 15% tax comes off, and pay above the limit adds none', () => {
    expect(superAdded(100_000, 12)).toBeCloseTo(10_200)
    expect(superAdded(500_000, 12)).toBe(superAdded(270_830, 12))
  })
})

describe('the pay needed', () => {
  it('adds up: with no growth the money lasts to the end, and $100 less pay does not', () => {
    for (const p of [plan({ ...FLAT }), plan({ ...FLAT, retireAge: 50 }), plan({ ...FLAT, retireAge: 50, savings: 0, superSavings: 2_500_000 }), plan({ ...FLAT, workSpending: 40_000, superRate: 0 })]) {
      const pay = payNeeded(p) as number
      const at = addUp(p, pay)
      expect(Math.min(at.left, at.at60)).toBeGreaterThan(-1)
      const less = addUp(p, pay - 100)
      expect(Math.min(less.left, less.at60)).toBeLessThan(0)
    }
  })
  it('super growth: a super balance being spent agrees with the annuity formula, after inflation', () => {
    // What is needed today to pay $5,000 at the start of each month for 34 years.
    const rate = (1.06 / 1.025) ** (1 / 12) - 1
    const need = (5_000 * (1 - (1 + rate) ** -(34 * 12)) * (1 + rate)) / rate
    const p = (superSavings: number) => plan({ age: 61, retireAge: 62, savings: 0, superSavings })
    expect(monthsToRetire(p(need + 1), 0)).toBe(0)
    expect(monthsToRetire(p(need - 100), 0)).toBeNull()
  })
  it('directions: more savings, a later age, less spending or a partner who earns each need less pay', () => {
    const base = payNeeded(plan()) as number
    for (const easier of [{ savings: 400_000 }, { retireAge: 65 }, { stages: flat(50_000) }, { partner: partner() }]) expect(payNeeded(plan(easier))).toBeLessThan(base)
    expect(payNeeded(plan({ superRate: 0 }))).toBeGreaterThan(base)
  })
  it('before-60: super cannot pay for the years before 60', () => {
    expect(payNeeded(plan({ ...FLAT, retireAge: 50, savings: 0, superSavings: 2_000_000 }))).toBeGreaterThan(payNeeded(plan({ ...FLAT, retireAge: 50, savings: 2_000_000 })) as number)
    expect(monthsToRetire(plan({ age: 50, savings: 0, superSavings: 9_000_000 }), 0)).toBeNull()
    expect(monthsToRetire(plan({ age: 60, retireAge: 61, savings: 0, superSavings: 9_000_000 }), 0)).toBe(0)
  })
  it('enough: with enough already, nothing more has to be earned', () => {
    const p = planFor(plan({ savings: 5_000_000 }), 10_000)
    expect(p?.pay).toBe(0)
    expect(p?.bands.map((b) => b.pay)).toEqual([50_000, 40_000, 30_000, 20_000, 10_000, 0])
    expect(monthsToRetire(plan({ savings: 5_000_000 }), 0)).toBe(0)
  })
  it('impossible: spending no pay could cover gives no answer', () => {
    expect(planFor(plan({ stages: flat(90_000_000) }), 10_000)).toBeNull()
  })
  it('extras: are spent on top of everything every year, and need more pay', () => {
    const p = plan({ stretch: 20_000 })
    expect(payNeeded(p)).toBe(payNeeded(plan({ stages: flat(80_000) })))
    expect(payNeeded({ ...p, workSpending: 50_000 })).toBe(payNeeded(plan({ stages: flat(80_000), workSpending: 70_000 })))
    expect(payNeeded(withoutExtras(p))).toBe(payNeeded(plan()))
    expect(payNeeded(p)).toBeGreaterThan(payNeeded(withoutExtras(p)) as number)
    expect(planFor(p, 10_000)?.saving).toBeCloseTo(takeHome(payNeeded(p) as number) - 80_000)
  })
  it('extras until an age: cost only the years up to it, before or after stopping work', () => {
    const until = (stretchToAge: number | null) => payNeeded(plan({ stretch: 20_000, stretchToAge })) as number
    expect(until(75)).toBe(payNeeded(plan({ workSpending: 80_000, stages: [{ spending: 80_000, toAge: 75 }, { spending: 60_000, toAge: null }] })))
    expect(until(60)).toBe(payNeeded(plan({ workSpending: 80_000 })))
    expect(until(95)).toBe(until(null))
    expect([payNeeded(plan()) as number, until(50), until(60), until(75), until(null)]).toEqual([payNeeded(plan()) as number, until(50), until(60), until(75), until(null)].sort((a, b) => a - b))
    // With no growth, 10 years of extras while working are 10 lots of 20,000 out of 20 years of pay.
    const p = plan({ ...FLAT, stretch: 20_000, stretchToAge: 50 })
    const left = (pay: number) => addUp(p, pay).left - 10 * 20_000
    expect(left(payNeeded(p) as number)).toBeGreaterThan(-1)
    expect(left((payNeeded(p) as number) - 100)).toBeLessThan(0)
  })
  it('extras cost: adds up the years before and after stopping work, and where the extra pay goes', () => {
    const p = plan({ ...FLAT, stretch: 20_000, stretchToAge: 70 })
    const [without, pay] = [payNeeded(withoutExtras(p)) as number, payNeeded(p) as number]
    const cost = extrasCost(p, without, pay)
    expect(cost).toMatchObject({ workingMonths: 240, retiredMonths: 120, working: 400_000, retired: 200_000, total: 600_000, share: 30_000, pay: pay - without, takeHome: takeHome(pay) - takeHome(without) })
    expect(cost.pay - cost.tax + cost.superAdded).toBeCloseTo(cost.kept)
    // With no growth and no pension, what is kept pays for the extras and nothing else, give or take rounding the pay to 100.
    expect(Math.abs(cost.kept - cost.share)).toBeLessThan(100)
    expect(extrasCost({ ...p, stretchToAge: 50 }, 0, 0)).toMatchObject({ workingMonths: 120, retiredMonths: 0, total: 200_000 })
    for (const stretchToAge of [null, 110]) expect(extrasCost({ ...p, stretchToAge }, 0, 0).total).toBe(55 * 20_000)
  })
  it('extras paid from super after 60: the money runs out when the sums say it does', () => {
    // At 60 there is 35 years of 60,000, which lasts 26 years and 3 months at 80,000.
    const short = extrasFromSuper(plan({ ...FLAT, stretch: 20_000 }))
    expect(short?.pay).toBe(payNeeded(plan({ ...FLAT, workSpending: 80_000 })))
    expect([46 * 12 + 3, 46 * 12 + 4]).toContain(short?.runsOut)
    expect(extrasFromSuper(plan())).toBeNull()
    expect(extrasFromSuper(plan({ stretch: 20_000, stretchToAge: 60 }))).toBeNull()
    expect(extrasFromSuper(plan({ stretch: 20_000, age: 61, retireAge: 65 }))).toBeNull()
  })
})

describe('spending that changes with age', () => {
  const stages = [{ spending: 100_000, toAge: 65 }, { spending: 80_000, toAge: 80 }, { spending: 50_000, toAge: null }]
  it('adds up: with no growth, each stage costs its years, and work years cost their own amount', () => {
    const p = plan({ ...FLAT, stages, workSpending: 70_000 })
    const left = (pay: number) => 200_000 + 20 * (takeHome(pay) + superAdded(pay, 12) - 70_000) - (5 * 100_000 + 15 * 80_000 + 15 * 50_000)
    const pay = payNeeded(p) as number
    expect(left(pay)).toBeGreaterThan(-1)
    expect(left(pay - 100)).toBeLessThan(0)
  })
  it('late: a stage that ends before the person stops work is never used', () => {
    const later = [{ spending: 60_000, toAge: 80 }, { spending: 50_000, toAge: null }]
    expect(payNeeded(plan({ workSpending: 70_000, stages: [{ spending: 500_000, toAge: 55 }, ...later] }))).toBe(payNeeded(plan({ workSpending: 70_000, stages: later })))
  })
  it('timeline: shows each change, with extras in it', () => {
    const events = (p: PlanInputs) => planFor(p, 10_000)?.timeline.map((r) => [40 + r.month / 12, ...r.events])
    expect(events(plan({ stages }))?.slice(2)).toEqual([[65, 'Spending changes to $80,000 a year'], [80, 'Spending changes to $50,000 a year'], [95, 'The end of the plan']])
    expect(events(plan({ stages, stretch: 20_000 }))?.[2]).toEqual([65, 'Spending changes to $100,000 a year'])
    expect(events(plan({ stages, stretch: 20_000, stretchToAge: 70 }))?.[3]).toEqual([70, 'Extras stop', 'Spending changes to $80,000 a year'])
    expect(events(plan({ stages, stretch: 20_000, stretchToAge: 65 }))?.[2]).toEqual([65, 'Extras stop', 'Spending changes to $80,000 a year'])
    expect(events(plan({ stretch: 20_000, stretchToAge: 50 }))?.[1]).toEqual([50, 'Extras stop', 'Spending changes to $60,000 a year'])
  })
  it('words', () => {
    expect(spendingText(stages)).toBe('$100,000 a year until 65, then $80,000 until 80, then $50,000')
    expect(spendingText(flat(60_000))).toBe('$60,000 a year')
  })
  it('form: reads back the same, waits for unfinished rows, and refuses ages out of order', () => {
    expect(readFields(fieldsFrom(plan({ stages }))).inputs).toEqual(plan({ stages }))
    const typed = (...rows: [string, string][]) => readFields({ ...NEW_FIELDS, age: '40', stages: rows.map(([spending, toAge]) => ({ spending, toAge })) })
    expect(typed(['100000', '65'], ['', ''])).toEqual({ inputs: null, problem: '' })
    expect(typed(['100000', ''], ['80000', ''])).toEqual({ inputs: null, problem: '' })
    for (const ages of [['80', '65'], ['65', '65'], ['30', '65'], ['65.5', '80'], ['65', '130']]) expect(typed(['100000', ages[0]], ['80000', ages[1]], ['50000', '']).problem).toContain('above the one before')
  })
})

describe('interest on savings', () => {
  /** Savings after a year in which pay exactly covers spending, so only the interest changes them. */
  const afterYear = (extra: Partial<PlanInputs>, pay: number) => {
    let left = 0
    const p = plan({ savings: 100_000, savingsRate: 5, superGrowth: 0, inflation: 0, stages: flat(takeHome(pay) || 1e-6), ...extra })
    runsOut(p, pay, 240, (month, moment) => { if (month === 12) left = moment.savings })
    return left
  }
  it('taxed: at the person\'s own rate, on top of pay', () => {
    // $5,000 of interest on $100,000 of pay is taxed at 30%, and 2% Medicare.
    expect(taxOnInterest([100_000], 5_000)).toBeCloseTo(1_600)
    expect(afterYear({}, 100_000)).toBeGreaterThan(103_300)
    expect(afterYear({}, 100_000)).toBeLessThan(103_400)
  })
  it('untaxed: with no pay, this much interest is under the tax-free amount', () => {
    expect(afterYear({}, 0)).toBeCloseTo(105_000, 0)
  })
  it('inflation: comes off what is left', () => {
    expect(afterYear({ inflation: 5 }, 0)).toBeCloseTo(100_000, 0)
    expect(afterYear({ inflation: 5 }, 100_000)).toBeLessThan(98_500)
  })
  it('couple: interest is shared, so a partner with no pay lowers its tax', () => {
    expect(taxOnInterest([100_000, 0], 5_000)).toBeCloseTo(800)
  })
  it('shown: what is left of each rate now', () => {
    const now = growthNow(plan({ savings: 100_000, savingsRate: 5 }), 100_000)
    expect(now.savings).toBeCloseTo((1.05 / 1.025 - 1) * 100 - 5 * 0.32, 5)
    expect(now.super).toBeCloseTo((1.06 / 1.025 - 1) * 100, 5)
    expect(growthNow(plan({ savings: 0, ...FLAT }), 100_000)).toEqual({ savings: 0, super: 0 })
  })
  it('matters: a higher bank rate or super growth needs less pay, and more inflation needs more', () => {
    const base = payNeeded(plan()) as number
    expect(payNeeded(plan({ savingsRate: 6 }))).toBeLessThan(base)
    expect(payNeeded(plan({ superGrowth: 7 }))).toBeLessThan(base)
    expect(payNeeded(plan({ inflation: 3.5 }))).toBeGreaterThan(base)
  })
})

describe('a partner', () => {
  it('adds up: with no growth, both pays, both supers and both savings count', () => {
    // They are the same age and stop together at 60, so the couple is one sum.
    const p = plan({ ...FLAT, partner: partner({ age: 40 }) })
    const left = (pay: number) => 200_000 + 10_000 + 80_000 + 20 * (takeHome(pay) + takeHome(55_000) + superAdded(pay, 12) + superAdded(55_000, 12) - 60_000) - 35 * 60_000
    const pay = payNeeded(p) as number
    expect(left(pay)).toBeGreaterThan(-1)
    expect(left(pay - 100)).toBeLessThan(0)
  })
  it('incomes: two jobs are taxed as one', () => {
    const one = plan({ partner: partner({ incomes: [{ name: '', pay: 55_000 }] }) })
    expect(payNeeded(plan({ partner: partner() }))).toBe(payNeeded(one))
    expect(planFor(one, 10_000)?.partnerTakeHome).toBe(takeHome(55_000))
  })
  it('stopped: a partner who has stopped work brings no pay', () => {
    const stopped = partner({ age: 62, retireAge: 60 })
    expect(payNeeded(plan({ partner: stopped }))).toBe(payNeeded(plan({ partner: { ...stopped, incomes: [] } })))
  })
  it('younger: the money has to last until the younger one reaches the last age', () => {
    const none = { superSavings: 0, savings: 0, incomes: [] }
    expect(payNeeded(plan({ partner: partner({ age: 30, ...none }) }))).toBeGreaterThan(payNeeded(plan({ partner: partner({ age: 40, ...none }) })) as number)
  })
  it('timeline: a row for each turning point, with their super locked until they are 60', () => {
    const rows = planFor(plan({ retireAge: 55, partner: partner({ retireAge: 58 }) }), 10_000)?.timeline ?? []
    expect(rows.map((r) => [r.month / 12, ...r.events])).toEqual([[0, 'Now'], [15, 'You stop work'], [20, 'Your super unlocks', 'Your partner stops work'], [22, 'Your partner\'s super unlocks'], [57, 'The end of the plan']])
    expect(rows[0]).toMatchObject({ savings: 210_000, supers: [{ balance: 0, locked: true }, { balance: 80_000, locked: true }] })
    expect(rows.map((r) => r.supers.map((s) => s.locked))).toEqual([[true, true], [true, true], [false, true], [false, false], [false, false]])
  })
  it('balances: super stays in its own balance when it unlocks, and is used only after savings', () => {
    // No growth and no pay needed: $60,000 a year out of $100,000 of savings, then super.
    const p = plan({ age: 59, retireAge: 60, savings: 160_000, superSavings: 3_000_000, ...FLAT, partner: { ...partner(), age: 58, retireAge: 58, savings: 0, incomes: [], superSavings: 500_000 } })
    const rows = planFor(p, 10_000)?.timeline ?? []
    expect(rows[1].events).toEqual(['You stop work', 'Your super unlocks'])
    expect(rows[1].savings).toBeCloseTo(100_000)
    expect(rows[1].supers[0]).toMatchObject({ balance: 3_000_000, locked: false })
    // A year on, $60,000 has come out of savings and neither super has been touched.
    expect(rows[2].savings).toBeCloseTo(40_000)
    expect(rows[2].supers.map((s) => s.balance)).toEqual([3_000_000, 500_000])
    const end = rows.at(-1)!
    expect(end.savings).toBe(0)
    expect(end.supers.reduce((sum, s) => sum + s.balance, 0)).toBeCloseTo(3_660_000 - 37 * 60_000)
  })
})

describe('bands of pay', () => {
  it('bands: run from the highest pay down, earlier above the target and later below it', () => {
    const p = planFor(plan({ retireAge: 57 }), 10_000)
    const bands = p?.bands ?? []
    expect(bands).toHaveLength(11)
    expect(bands[5]).toMatchObject({ pay: p?.pay, target: true, late: 0, selfFunded: 36 })
    expect(bands[0].pay - bands[1].pay).toBe(10_000)
    for (const b of bands.slice(0, 5)) expect(b.late).toBeLessThan(0)
    for (const b of bands.slice(6)) if (b.late !== null) expect(b.late).toBeGreaterThan(0)
    expect(bands[6].late).not.toBeNull()
  })
  it('month: a band\'s age is the first month that works', () => {
    const p = plan({ ...FLAT })
    const pay = (payNeeded(p) as number) + 10_000
    const months = monthsToRetire(p, pay) as number
    const left = (m: number) => 200_000 + (m / 12) * (takeHome(pay) + superAdded(pay, 12) - 60_000) - (55 - m / 12) * 60_000
    expect(left(months)).toBeGreaterThan(-1)
    expect(left(months - 1)).toBeLessThan(0)
  })
  it('now: what the person earns now, all jobs together', () => {
    const p = planFor(plan({ incomes: [{ name: 'Office', pay: 70_000 }, { name: 'Weekends', pay: 15_000 }] }), 10_000)
    expect(p?.now).toMatchObject({ pay: 85_000, late: monthsToRetire(plan(), 85_000)! - 240 })
    expect(planFor(plan(), 10_000)?.now).toBeNull()
  })
  it('words', () => {
    const band = { pay: 1, takeHome: 1, late: -27, selfFunded: 0, target: false }
    expect(compared(band)).toBe('2 years 3 months earlier')
    expect(compared({ ...band, late: 12 })).toBe('1 year later')
    expect(compared({ ...band, late: 1 })).toBe('1 month later')
    expect(compared({ ...band, late: null })).toBe('Never enough to retire')
    expect(bandAge(band, 60)).toBe('57 and 9 months')
    expect(bandAge({ ...band, late: -24 }, 60)).toBe('58')
    expect(span(14)).toBe('1 year 2 months')
    expect(dollars(1234567.4)).toBe('$1,234,567')
    expect(dollars(-0.2)).toBe('$0')
  })
})

describe('ages', () => {
  it('whole years, or years and months', () => {
    expect([ageText(804), ageText(805), ageText(821)]).toEqual(['67', '67 and 1 month', '68 and 5 months'])
  })
})

describe('the form', () => {
  it('amount: reads money as people type it', () => {
    expect(['$60,000', ' 60 000 ', '3.5%', '.5', '', '-5', '6o', '1.2.3'].map(amount)).toEqual([60_000, 60_000, 3.5, 0.5, null, null, null, null])
  })
  it('read: only the age and spending have to be filled in; the rest starts filled or counts as none', () => {
    expect(readFields(NEW_FIELDS)).toEqual({ inputs: null, problem: '' })
    expect(readFields({ ...NEW_FIELDS, age: '40', stages: [{ spending: '60,000', toAge: '' }] }).inputs).toEqual(plan({ savings: 0, agePension: 'homeowner' }))
  })
  it('back: a saved plan fills the form and reads back the same', () => {
    for (const p of [plan(), plan({ agePension: 'non-homeowner', workSpending: 0, savings: 0, superSavings: 1_234.5, stretch: 20_000, stretchToAge: 75, incomes: [{ name: 'Office', pay: 70_000 }], partner: partner() })]) expect(readFields(fieldsFrom(p)).inputs).toEqual(p)
  })
  it('problems', () => {
    const bad = (extra: Partial<typeof NEW_FIELDS>) => readFields({ ...NEW_FIELDS, age: '40', stages: [{ spending: '60000', toAge: '' }], ...extra }).problem
    expect(bad({ age: '61' })).toContain('above your age now')
    expect(bad({ age: '4' })).toContain('from 15 to 99')
    expect(bad({ stages: [{ spending: 'lots', toAge: '' }] })).toContain('numbers only')
    expect(bad({ workSpending: 'x' })).toContain('numbers only')
    expect(bad({ partner: true, partnerAge: '9' })).toContain('partner\'s age')
    expect(bad({ partner: true, partnerAge: '40', partnerRetireAge: '5' })).toContain('partner stops work')
    expect(bad({ partner: true })).toBe('')
    expect(bad({ incomes: [{ name: 'Office', pay: 'x' }] })).toContain('numbers only')
    expect(bad({ incomes: [{ name: 'Office', pay: '' }] })).toBe('')
    expect(bad({ stages: [{ spending: '0', toAge: '' }] })).toContain('plan to spend')
    expect(bad({ lastAge: '60' })).toContain('above your retirement age')
    expect(bad({ inflation: '16' })).toContain('up to 15%')
    for (const age of ['40', '75.5', '121']) expect(bad({ stretch: '10000', stretchToAge: age })).toContain('extras stop')
    expect(bad({ stretchToAge: '40' }), 'with no extras, their age does not count').toBe('')
    expect(bad({ superRate: '31' })).toContain('up to 30%')
  })
})
