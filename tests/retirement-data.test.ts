import { describe, expect, it } from 'vitest'
import { addScenario, retirementActions, GONE, liveScenarios, NAME_NEEDED, startRates } from '../src/retirement/scenarios.ts'
import { BAD_BACKUP, exportCsv, exportJson, mergeData, parseJson } from '../src/retirement/transfer.ts'
import { START_RATES } from '../src/retirement/form.ts'
import { emptyRetirement, type RetirementData, type PlanInputs } from '../src/retirement/types.ts'

const inputs: PlanInputs = { age: 40, retireAge: 60, savings: 200_000, superSavings: 0, stages: [{ spending: 60_000, toAge: null }], stretch: 0, stretchToAge: null, house: null, workSpending: null, savingsRate: 4.5, superGrowth: 6, inflation: 2.5, lastAge: 95, superRate: 12, incomes: [], partner: null, agePension: 'none' }
const NOW = new Date('2027-01-04T00:00:00.000Z')
const LATER = new Date('2027-01-05T00:00:00.000Z')
const one = (name = 'Stop at 60') => addScenario(emptyRetirement(), 'a', name, inputs, NOW)

/** The actions over data held here, with refusals kept as the app would show them. */
function harness(data: RetirementData = emptyRetirement()) {
  const at = { data, message: '' }
  let n = 0
  const actions = retirementActions((change) => {
    try { at.data = change(at.data, LATER); return true } catch (error) { at.message = (error as Error).message; return false }
  }, () => 'new' + (n += 1))
  return { at, actions }
}

describe('scenarios', () => {
  it('add, save and remove', () => {
    const { at, actions } = harness()
    expect(actions.add('  First ', inputs)).toBe('new1')
    expect(at.data.scenarios).toEqual([{ id: 'new1', name: 'First', inputs, updatedAt: LATER.toISOString() }])
    expect(actions.save('new1', 'Second', { ...inputs, age: 41 })).toBe(true)
    expect(liveScenarios(at.data)[0]).toMatchObject({ name: 'Second', inputs: { age: 41 } })
    expect(actions.remove('new1')).toBe(true)
    expect(liveScenarios(at.data)).toEqual([])
  })
  it('refused: no name, and a scenario that has gone', () => {
    const { at, actions } = harness()
    expect(actions.add(' ', inputs)).toBeNull()
    expect(at.message).toBe(NAME_NEEDED)
    expect(actions.save('x', 'Name', inputs)).toBe(false)
    expect(at.message).toBe(GONE)
  })
})

describe('defaults for new plans', () => {
  const mine = { savingsRate: 5.3, superGrowth: 7, inflation: 3 }
  it('set: the app\'s own until the person sets theirs, and saved scenarios do not change', () => {
    const { at, actions } = harness(one())
    expect(startRates(at.data)).toEqual(START_RATES)
    expect(actions.setRates(mine)).toBe(true)
    expect(actions.setRates({ ...mine, inflation: 4 })).toBe(true)
    expect(at.data.defaults).toEqual([{ id: 'defaults', updatedAt: LATER.toISOString(), ...mine, inflation: 4 }])
    expect(startRates(at.data).inflation).toBe(4)
    expect(at.data.scenarios).toEqual(one().scenarios)
  })
  it('kept: in the file, with the later change winning, and none in older files', () => {
    const with3 = { ...one(), defaults: [{ id: 'defaults', updatedAt: NOW.toISOString(), ...mine }] }
    const with4 = { ...one(), defaults: [{ id: 'defaults', updatedAt: LATER.toISOString(), ...mine, inflation: 4 }] }
    expect(parseJson(exportJson(with3))).toEqual(with3)
    expect(startRates(mergeData(with4, with3)).inflation).toBe(4)
    expect(startRates(mergeData(with3, with4)).inflation).toBe(4)
    expect(parseJson(JSON.stringify({ version: 1, scenarios: one().scenarios })).defaults).toEqual([])
    expect(() => parseJson(JSON.stringify({ ...with3, defaults: [{ ...with3.defaults[0], inflation: 99 }] }))).toThrow(BAD_BACKUP)
  })
})

describe('the backup file', () => {
  it('round trip', () => { expect(parseJson(exportJson(one()))).toEqual(one()) })
  it('refuses anything that is not a backup, or holds numbers the app would not take', () => {
    const wrong = (extra: object) => exportJson({ version: 1, defaults: [], scenarios: [{ ...one().scenarios[0], inputs: { ...inputs, ...extra } }] })
    for (const text of ['', 'null', '[]', '{}', '{"version":2,"scenarios":[]}', '{"version":1,"scenarios":[{"id":"a"}]}', wrong({ age: 70 }), wrong({ savings: -1 }), wrong({ inflation: '3' }), wrong({ workSpending: 'x' }), wrong({ stages: [] }), wrong({ stages: [{ spending: 5, toAge: 65 }] }), wrong({ stages: [{ spending: 5, toAge: null }, { spending: 5, toAge: null }] }), wrong({ partner: { age: 40 } }), wrong({ incomes: [{ pay: 5 }] }), wrong({ agePension: 'maybe' })]) {
      expect(() => parseJson(text), text).toThrow(BAD_BACKUP)
    }
  })
  it('older files: one amount of spending is one stage, and one growth rate becomes the interest on savings, unless it was never changed, and the Age Pension is counted', () => {
    const old = (growth: number) => {
      const rest: Partial<PlanInputs> = { ...inputs }
      for (const key of ['savingsRate', 'superGrowth', 'inflation', 'stages', 'agePension'] as const) delete rest[key]
      return parseJson(JSON.stringify({ version: 1, scenarios: [{ ...one().scenarios[0], inputs: { ...rest, spending: 60_000, growth } }] })).scenarios[0]
    }
    expect(old(5.3).inputs).toEqual({ ...inputs, savingsRate: 5.3, agePension: 'homeowner' })
    expect(old(3.5).inputs).toEqual({ ...inputs, agePension: 'homeowner' })
    expect(() => old(-1)).toThrow(BAD_BACKUP)
  })
  it('merge: the later change to a scenario wins, and both devices\' scenarios are kept', () => {
    const mine = addScenario(one(), 'b', 'Mine', inputs, NOW)
    const theirs = addScenario(emptyRetirement(), 'a', 'Renamed', inputs, LATER)
    expect(liveScenarios(mergeData(mine, theirs)).map((s) => s.name)).toEqual(['Mine', 'Renamed'])
  })
  it('restore: brings back a scenario deleted or changed since, and keeps the others', () => {
    const { at, actions } = harness(addScenario(one(), 'b', 'Other', inputs, NOW))
    actions.remove('a')
    expect(actions.restore(exportJson(one()))).toBe(1)
    expect(liveScenarios(at.data).map((s) => s.name)).toEqual(['Other', 'Stop at 60'])
    expect(actions.restore('nope')).toBeNull()
    expect(at.message).toBe(BAD_BACKUP)
  })
})

describe('the spreadsheet', () => {
  it('has a heading row, then each scenario with its answer', () => {
    const [head, row, end] = exportCsv(one()).split('\r\n')
    expect(head.split(',')).toHaveLength(30)
    expect(row).toMatch(/^Stop at 60,40,60,0,200000,60000,"\$60,000 a year",0,,4.5,6,2.5,95,12,0,,,,,,Left out,,130700,,130700,,\d+,0,\d+,\d+$/)
    expect(end).toBe('')
  })
  it('partner: their jobs added together, and the stretch\'s own answer', () => {
    const both = { ...inputs, stretch: 20_000, partner: { age: 38, retireAge: 60, superSavings: 1, savings: 2, incomes: [{ name: 'Shop', pay: 30_000 }, { name: 'School', pay: 25_000 }] } }
    const cells = exportCsv(addScenario(emptyRetirement(), 'a', 'Both', both, NOW)).split('\r\n')[1].replace('"$60,000 a year"', '').split(',')
    expect(cells.slice(15, 20)).toEqual(['38', '60', '1', '2', '55000'])
    expect(Number(cells[23])).toBeGreaterThan(Number(cells[22]))
  })
  it('names: quoted when they need it, and never run as a formula', () => {
    expect(exportCsv(one('Me, "early"'))).toContain('\r\n"Me, ""early""",40')
    expect(exportCsv(one('=1+1'))).toContain("\r\n'=1+1,40")
  })
  it('leaves out deleted scenarios', () => {
    const data = one()
    data.scenarios[0].deleted = true
    expect(exportCsv(data).split('\r\n')).toHaveLength(2)
  })
})
