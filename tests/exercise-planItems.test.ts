import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { NO_EXERCISE } from '../src/exercise/library.ts'
import { NO_PLAN } from '../src/exercise/plans.ts'
import { ITEM_SETS, ITEM_TARGET, NO_ITEM, PLAN_EMPTY, addPlanItem, checkItem, removePlanItem, replacePlanItems, type ItemInput } from '../src/exercise/planItems.ts'
import { ExerciseError, type ExerciseData, type PlanItem } from '../src/exercise/types.ts'
import { NOW, sampleData, samplePlan } from './exercise-fixtures.ts'

const at = NOW.toISOString()
const fails = (f: () => unknown, message: string): void => {
  try { f() } catch (e) {
    expect(e instanceof ExerciseError, message).toBe(true)
    expect((e as Error).message).toBe(message)
    return
  }
  throw new Error('expected ' + message)
}
const curl: ItemInput = { day: 'tue', exerciseId: 'curl', sets: 3, target: { reps: 10, kilograms: 5 } }

describe('exercise planItems', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/planItems.ts', import.meta.url)), 'utf8')
    const froms = [...source.matchAll(/ from '([^']+)'/g)].map((m) => m[1])
    expect([...new Set(froms)].sort()).toEqual(['../shared/records.ts', './library.ts', './plans.ts', './types.ts'])
  })
  it('check-exercise', () => {
    const d = sampleData()
    fails(() => checkItem(d, { ...curl, exerciseId: 'nope', sets: 0 }), NO_EXERCISE)
    const gone: ExerciseData = { ...d, exercises: d.exercises.map((e) => (e.id === 'curl' ? { ...e, deleted: true } : e)) }
    fails(() => checkItem(gone, curl), NO_EXERCISE)
  })
  it('check-sets', () => {
    const d = sampleData()
    for (const sets of [0, 21, 2.5, Number.NaN]) fails(() => checkItem(d, { ...curl, sets, target: { reps: -1 } }), ITEM_SETS)
    expect(checkItem(d, { ...curl, sets: 20 }).sets).toBe(20)
    expect(checkItem(d, { ...curl, sets: 1 }).sets).toBe(1)
  })
  it('check-target', () => {
    const d = sampleData()
    fails(() => checkItem(d, { ...curl, target: { reps: 0 } }), ITEM_TARGET)
    fails(() => checkItem(d, { ...curl, target: { kilograms: Number.NaN } }), ITEM_TARGET)
    fails(() => checkItem(d, { ...curl, target: { reps: Number.POSITIVE_INFINITY } }), ITEM_TARGET)
    expect(checkItem(d, { ...curl, target: { seconds: -5 } }).target).toEqual({})
    expect(checkItem(d, { ...curl, target: {} }).target).toEqual({})
    const noType: ExerciseData = { ...d, types: d.types.map((t) => (t.id === 'weights' ? { ...t, deleted: true } : t)) }
    expect(checkItem(noType, curl).target).toEqual({})
  })
  it('clean', () => {
    const d = sampleData()
    const input: ItemInput = { ...curl, target: { kilograms: 5, seconds: 30 } }
    const r = checkItem(d, input)
    expect(r).toEqual({ day: 'tue', exerciseId: 'curl', sets: 3, target: { kilograms: 5 } })
    expect(r).not.toBe(input)
    expect(Object.keys(checkItem(d, { ...curl, target: { kilograms: 5, reps: 10 } }).target)).toEqual(['reps', 'kilograms'])
  })
  it('by-id', () => {
    const d: ExerciseData = { ...sampleData(), plans: [samplePlan({ id: 'old', deleted: true }), ...sampleData().plans] }
    fails(() => addPlanItem(d, 'old', curl, NOW, 'x'), NO_PLAN)
    fails(() => removePlanItem(d, 'nope', 'i1', NOW), NO_PLAN)
    fails(() => replacePlanItems(d, 'old', [curl], NOW, () => 'x'), NO_PLAN)
    const r = addPlanItem(d, 'plan1', curl, NOW, 'x')
    expect(r.plans[0]).toBe(d.plans[0])
    expect(r.plans[1].items).toHaveLength(5)
  })
  it('add', () => {
    const d = sampleData()
    const r = addPlanItem(d, 'plan2', curl, NOW, 'new1')
    expect(r.plans[1].items.at(-1)).toEqual({ id: 'new1', day: 'tue', exerciseId: 'curl', sets: 3, target: { reps: 10, kilograms: 5 } })
    expect(r.plans[1].updatedAt).toBe(at)
    expect(d.plans[1].items).toHaveLength(1)
    fails(() => addPlanItem(d, 'plan2', { ...curl, sets: 0 }, NOW, 'x'), ITEM_SETS)
  })
  it('remove', () => {
    const d = sampleData()
    fails(() => removePlanItem(d, 'plan1', 'w1', NOW), NO_ITEM)
    const r = removePlanItem(d, 'plan1', 'i2', NOW)
    expect(r.plans[0].items.map((i: PlanItem) => i.id)).toEqual(['i1', 'i3', 'i4'])
    expect(r.plans[0].updatedAt).toBe(at)
  })
  it('replace', () => {
    const d = sampleData()
    fails(() => replacePlanItems(d, 'plan1', [], NOW, () => 'x'), PLAN_EMPTY)
    fails(() => replacePlanItems(d, 'plan1', [curl, { ...curl, exerciseId: 'nope' }], NOW, () => 'x'), NO_EXERCISE)
    let n = 0
    const r = replacePlanItems(d, 'plan1', [curl, { day: 'sat', exerciseId: 'plank', sets: 1, target: { seconds: 30, reps: 4 } }], NOW, () => 'id' + String(++n))
    expect(r.plans[0].items).toEqual([
      { id: 'id1', day: 'tue', exerciseId: 'curl', sets: 3, target: { reps: 10, kilograms: 5 } },
      { id: 'id2', day: 'sat', exerciseId: 'plank', sets: 1, target: { seconds: 30 } },
    ])
    expect(r.plans[0]).toMatchObject({ name: 'Gentle start', active: true, updatedAt: at })
  })
})
