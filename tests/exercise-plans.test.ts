import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { NO_PLAN, PLAN_NAME_BLANK, PLAN_NAME_LONG, addPlan, copyPlan, deletePlan, renamePlan, setPlanActive } from '../src/exercise/plans.ts'
import { ExerciseError, type ExerciseData } from '../src/exercise/types.ts'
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

describe('exercise plans', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/plans.ts', import.meta.url)), 'utf8')
    expect(source.split('\n').filter((l) => l.startsWith('import'))).toEqual([
      "import { touch } from '../shared/records.ts'",
      "import { ExerciseError } from './types.ts'",
      "import type { ExerciseData, Plan } from './types.ts'",
    ])
  })
  it('check-name', () => {
    const d = sampleData()
    fails(() => addPlan(d, '  ', NOW, 'p'), PLAN_NAME_BLANK)
    fails(() => addPlan(d, 'a'.repeat(101), NOW, 'p'), PLAN_NAME_LONG)
    fails(() => renamePlan(d, 'plan1', '', NOW), PLAN_NAME_BLANK)
    expect(addPlan(d, 'Gentle start', NOW, 'p').plans).toHaveLength(3)
  })
  it('add-plan', () => {
    const d = sampleData()
    const r = addPlan(d, ' Mornings ', NOW, 'p3')
    expect(r.plans.at(-1)).toEqual({ id: 'p3', name: 'Mornings', active: true, items: [], updatedAt: at })
    expect(d.plans).toHaveLength(2)
  })
  it('by-id', () => {
    const d: ExerciseData = { ...sampleData(), plans: [samplePlan({ id: 'old', deleted: true }), ...sampleData().plans] }
    fails(() => renamePlan(d, 'old', 'Back', NOW), NO_PLAN)
    fails(() => deletePlan(d, 'nope', NOW), NO_PLAN)
    fails(() => copyPlan(d, 'old', NOW, 'c'), NO_PLAN)
    fails(() => setPlanActive(d, 'old', true, NOW), NO_PLAN)
    const r = renamePlan(d, 'plan2', 'Walks', NOW)
    expect(r.plans.map((p) => p.name)).toEqual(['Gentle start', 'Gentle start', 'Walks'])
    expect(r.plans[0]).toBe(d.plans[0])
  })
  it('rename', () => {
    const r = renamePlan(sampleData(), 'plan1', '  Easy weeks ', NOW)
    expect(r.plans[0]).toMatchObject({ name: 'Easy weeks', updatedAt: at, active: true })
    expect(r.plans[0].items).toHaveLength(4)
  })
  it('delete', () => {
    const d = sampleData()
    const r = deletePlan(d, 'plan1', NOW)
    expect(r.plans[0]).toMatchObject({ id: 'plan1', deleted: true, updatedAt: at })
    expect(r.logs).toEqual(d.logs)
  })
  it('copy', () => {
    const d = sampleData()
    const r = copyPlan(d, 'plan1', NOW, 'copy1')
    const copy = r.plans[2]
    expect(copy).toMatchObject({ id: 'copy1', name: 'Copy of Gentle start', active: false, updatedAt: at })
    expect(copy.items).toEqual(d.plans[0].items)
    expect(copy.items[0]).not.toBe(d.plans[0].items[0])
    expect(copy.items[0].target).not.toBe(d.plans[0].items[0].target)
    expect(r.plans[0]).toBe(d.plans[0])
  })
  it('active', () => {
    const d = sampleData()
    const r = setPlanActive(d, 'plan2', true, NOW)
    expect(r.plans.map((p) => p.active)).toEqual([true, true])
    expect(r.plans[1].updatedAt).toBe(at)
    expect(setPlanActive(r, 'plan1', false, NOW).plans.map((p) => p.active)).toEqual([false, true])
  })
})
