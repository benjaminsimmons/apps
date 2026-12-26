import { describe, expect, it } from 'vitest'
import { loadData, saveData } from '../src/retirement/persist.ts'
import { addScenario, liveScenarios } from '../src/retirement/scenarios.ts'
import { exportJson } from '../src/retirement/transfer.ts'
import { emptyRetirement, type PlanInputs } from '../src/retirement/types.ts'
import type { TextStore } from '../src/shared/storage.ts'

const inputs: PlanInputs = { age: 40, retireAge: 60, savings: 200_000, superSavings: 0, stages: [{ spending: 60_000, toAge: null }], stretch: 0, stretchToAge: null, house: null, workSpending: null, savingsRate: 4.5, superGrowth: 6, inflation: 2.5, lastAge: 95, superRate: 12, incomes: [], partner: null, agePension: 'none' }
const NOW = new Date('2027-01-04T00:00:00.000Z')
const LATER = new Date('2027-01-05T00:00:00.000Z')
const one = addScenario(emptyRetirement(), 'a', 'First', inputs, NOW)
const two = addScenario(one, 'b', 'Second', inputs, LATER)

function store(files: Record<string, string>, failing: string[] = []) {
  const m = new Map(Object.entries(files))
  const s: TextStore = {
    kind: 'browser', label: 'Test',
    read: (name) => (failing.includes(name) ? Promise.reject(new Error('no answer')) : Promise.resolve(m.get(name) ?? null)),
    write: (name, text) => { m.set(name, text); return Promise.resolve() },
  }
  return { m, s }
}

describe('scenarios saved as budget.json', () => {
  it('open, and are saved under the new name at once, with the old file left as it was', async () => {
    const { m, s } = store({ 'budget.json': exportJson(one) })
    expect(await loadData(s)).toEqual(one)
    expect(m.get('retirement.json')).toBe(exportJson(one))
    await saveData(s, two)
    expect(m.get('retirement.json')).toBe(exportJson(two))
    expect(m.get('budget.json')).toBe(exportJson(one))
  })
  it('a later change made by an older version is merged in, and one removed since stays removed', async () => {
    expect(await loadData(store({ 'retirement.json': exportJson(one), 'budget.json': exportJson(two) }).s)).toEqual(two)
    const removed = { ...one, scenarios: one.scenarios.map((s) => ({ ...s, deleted: true, updatedAt: LATER.toISOString() })) }
    expect(liveScenarios(await loadData(store({ 'retirement.json': exportJson(removed), 'budget.json': exportJson(one) }).s))).toEqual([])
  })
  it('an old file that cannot be read never hides the new one, and is never taken as empty', async () => {
    expect(await loadData(store({ 'retirement.json': exportJson(one), 'budget.json': 'broken' }).s)).toEqual(one)
    expect(await loadData(store({ 'retirement.json': exportJson(one) }, ['budget.json']).s)).toEqual(one)
    await expect(loadData(store({}, ['budget.json']).s)).rejects.toThrow('no answer')
    const broken = store({ 'budget.json': 'broken' })
    await expect(loadData(broken.s)).rejects.toThrow()
    expect(broken.m.has('retirement.json')).toBe(false)
  })
  it('nothing saved: starts empty and writes nothing', async () => {
    const { m, s } = store({})
    expect(await loadData(s)).toEqual(emptyRetirement())
    expect(m.size).toBe(0)
  })
})
