import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { applyTemplate } from '../src/exercise/templates.ts'
import { emptyExerciseData, type ExerciseData, type Template } from '../src/exercise/types.ts'
import { NOW, STAMP, sampleExercise } from './exercise-fixtures.ts'

const at = NOW.toISOString()
const template = (): Template => ({
  id: 't1', name: 'Two moves', whoFor: 'Anyone.', description: 'Made up.',
  types: [{ id: 't-reps', name: 'Reps', measures: ['reps'], updatedAt: STAMP }],
  exercises: [sampleExercise('t-squat', 'Squat', 't-reps'), sampleExercise('t-lunge', 'Lunge', 't-reps')],
  plan: { name: 'Two moves plan', items: [
    { id: 'a', day: 'mon', exerciseId: 't-squat', sets: 2, target: { reps: 10 } },
    { id: 'b', day: 'thu', exerciseId: 't-lunge', sets: 1, target: {} },
  ] },
})

describe('exercise templates', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/templates.ts', import.meta.url)), 'utf8')
    expect(source.split('\n').filter((l) => l.startsWith('import'))).toEqual([
      "import type { Rec } from '../shared/records.ts'",
      "import type { ExerciseData, Template } from './types.ts'",
    ])
  })
  it('bring', () => {
    const start: ExerciseData = {
      ...emptyExerciseData(),
      exercises: [sampleExercise('t-squat', 'My squat', 't-reps'), sampleExercise('t-lunge', 'Old lunge', 't-reps', { deleted: true }), sampleExercise('mine', 'Mine', 't-reps')],
    }
    const r = applyTemplate(start, template(), NOW, 'p1')
    expect(r.types).toEqual([{ id: 't-reps', name: 'Reps', measures: ['reps'], updatedAt: at }])
    expect(r.exercises.map((e) => e.name)).toEqual(['My squat', 'Lunge', 'Mine'])
    expect(r.exercises[0]).toBe(start.exercises[0])
    expect(r.exercises[1]).toEqual({ id: 't-lunge', name: 'Lunge', typeId: 't-reps', howTo: '', updatedAt: at })
    expect(r.exercises[1].deleted).toBeUndefined()
  })
  it('plan', () => {
    const t = template()
    const r = applyTemplate(emptyExerciseData(), t, NOW, 'p1')
    expect(r.plans).toEqual([{ id: 'p1', name: 'Two moves plan', active: true, items: t.plan.items, updatedAt: at }])
    expect(r.plans[0].items[0]).not.toBe(t.plan.items[0])
    expect(r.plans[0].items[0].target).not.toBe(t.plan.items[0].target)
  })
  it('twice', () => {
    const once = applyTemplate(emptyExerciseData(), template(), NOW, 'p1')
    const twice = applyTemplate(once, template(), NOW, 'p2')
    expect(twice.types).toHaveLength(1)
    expect(twice.exercises).toHaveLength(2)
    expect(twice.plans.map((p) => p.id)).toEqual(['p1', 'p2'])
  })
  it('unchanged', () => {
    const t = template()
    const before = JSON.stringify(t)
    const d = emptyExerciseData()
    const r = applyTemplate(d, t, NOW, 'p1')
    r.plans[0].items[0].target.reps = 99
    r.types[0].measures.push('seconds')
    expect(JSON.stringify(t)).toBe(before)
    expect(d).toEqual(emptyExerciseData())
  })
})
