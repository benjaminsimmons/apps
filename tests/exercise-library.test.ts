import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  EXERCISE_NAME_BLANK, EXERCISE_NAME_LONG, EXERCISE_NAME_TAKEN, NO_EXERCISE, NO_TYPE, TYPE_IN_USE, TYPE_NAME_BLANK, TYPE_NAME_TAKEN, TYPE_NO_MEASURE,
  addExercise, addType, blankExercise, deleteExercise, deleteType, updateExercise,
} from '../src/exercise/library.ts'
import { ExerciseError, type ExerciseData, type PlanItem } from '../src/exercise/types.ts'
import { NOW, sampleData, sampleExercise } from './exercise-fixtures.ts'

const at = NOW.toISOString()
const fails = (f: () => unknown, message: string): void => {
  try { f() } catch (e) {
    expect(e instanceof ExerciseError, message).toBe(true)
    expect((e as Error).message).toBe(message)
    return
  }
  throw new Error('expected ' + message)
}
const squat = { name: 'Chair squat', typeId: 'reps', howTo: '' }

describe('exercise library', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/library.ts', import.meta.url)), 'utf8')
    const froms = [...source.matchAll(/ from '([^']+)'/g)].map((m) => m[1])
    expect([...new Set(froms)].sort()).toEqual(['../shared/records.ts', './links.ts', './types.ts'])
    const values = [...source.matchAll(/^import \{([^}]*)\} from '\.\/types\.ts'/gm)].flatMap((m) => m[1].split(',').map((n) => n.trim()))
    expect(values).toContain('ExerciseError')
    expect(values).toContain('MEASURES')
  })
  it('blank', () => {
    const a = blankExercise('reps')
    expect(a).toEqual({ name: '', typeId: 'reps', howTo: '' })
    a.name = 'x'
    expect(blankExercise('reps').name).toBe('')
  })
  it('type-name', () => {
    const d = sampleData()
    fails(() => addType(d, { name: '  ', measures: [] }, NOW, 't'), TYPE_NAME_BLANK)
    fails(() => addType(d, { name: ' strength ', measures: ['reps'] }, NOW, 't'), TYPE_NAME_TAKEN)
    const gone: ExerciseData = { ...d, types: d.types.map((t) => (t.id === 'hold' ? { ...t, deleted: true } : t)) }
    expect(addType(gone, { name: 'Hold', measures: ['seconds'] }, NOW, 't').types).toHaveLength(5)
  })
  it('type-measures', () => {
    const d = sampleData()
    fails(() => addType(d, { name: 'Swim', measures: [] }, NOW, 't'), TYPE_NO_MEASURE)
    const r = addType(d, { name: 'Swim', measures: ['seconds', 'kilometres', 'seconds'] }, NOW, 't')
    expect(r.types.at(-1)?.measures).toEqual(['seconds', 'kilometres'])
  })
  it('add-type', () => {
    const d = sampleData()
    const r = addType(d, { name: '  Swim ', measures: ['kilometres'] }, NOW, 'swim')
    expect(r.types.at(-1)).toEqual({ id: 'swim', name: 'Swim', measures: ['kilometres'], updatedAt: at })
    expect(d.types).toHaveLength(4)
  })
  it('delete-type', () => {
    const d = sampleData()
    fails(() => deleteType(d, 'nope', NOW), NO_TYPE)
    fails(() => deleteType(d, 'reps', NOW), TYPE_IN_USE)
    const unused = addType(d, { name: 'Swim', measures: ['kilometres'] }, NOW, 'swim')
    const r = deleteType(unused, 'swim', NOW)
    expect(r.types.at(-1)).toMatchObject({ id: 'swim', deleted: true, updatedAt: at })
    fails(() => deleteType(r, 'swim', NOW), NO_TYPE)
    const noCurl = deleteExercise(d, 'curl', NOW)
    expect(deleteType(noCurl, 'weights', NOW).types[2].deleted).toBe(true)
  })
  it('exercise-name', () => {
    const d = sampleData()
    fails(() => addExercise(d, { ...squat, name: ' ' }, NOW, 'x'), EXERCISE_NAME_BLANK)
    fails(() => addExercise(d, { ...squat, name: 'a'.repeat(101) }, NOW, 'x'), EXERCISE_NAME_LONG)
    expect(addExercise(d, { ...squat, name: 'a'.repeat(100) }, NOW, 'x').exercises).toHaveLength(6)
    fails(() => addExercise(d, { ...squat, name: 'CHAIR SQUAT' }, NOW, 'x'), EXERCISE_NAME_TAKEN)
    fails(() => updateExercise(d, 'pushup', squat, NOW), EXERCISE_NAME_TAKEN)
    expect(updateExercise(d, 'squat', { ...squat, name: 'chair SQUAT' }, NOW).exercises[0].name).toBe('chair SQUAT')
    fails(() => addExercise(d, { ...squat, name: 'Lunge', typeId: 'nope' }, NOW, 'x'), NO_TYPE)
    const gone: ExerciseData = { ...d, exercises: d.exercises.map((e) => (e.id === 'squat' ? { ...e, deleted: true } : e)) }
    expect(addExercise(gone, squat, NOW, 'x').exercises).toHaveLength(6)
  })
  it('add-exercise', () => {
    const d = sampleData()
    const r = addExercise(d, { name: ' Lunge ', typeId: 'reps', howTo: '  Step forward.\nStep back.  ' }, NOW, 'lunge')
    expect(r.exercises.at(-1)).toEqual({ id: 'lunge', name: 'Lunge', typeId: 'reps', howTo: 'Step forward.\nStep back.', updatedAt: at })
    expect(d.exercises).toHaveLength(5)
  })
  it('by-id', () => {
    const d: ExerciseData = { ...sampleData(), exercises: [sampleExercise('old', 'Old', 'reps', { deleted: true }), ...sampleData().exercises] }
    fails(() => updateExercise(d, 'old', { ...squat, name: 'Again' }, NOW), NO_EXERCISE)
    fails(() => updateExercise(d, 'nope', squat, NOW), NO_EXERCISE)
    fails(() => deleteExercise(d, 'old', NOW), NO_EXERCISE)
    const r = updateExercise(d, 'pushup', { name: 'Push-up', typeId: 'reps', howTo: '' }, NOW)
    expect(r.exercises.map((e) => e.name)).toEqual(['Old', 'Chair squat', 'Push-up', 'Plank on the knees', 'Dumbbell curl', 'Brisk walk'])
    expect(r.exercises[0]).toBe(d.exercises[0])
  })
  it('update-exercise', () => {
    const d = sampleData()
    const r = updateExercise(d, 'plank', { name: ' Plank ', typeId: 'reps', howTo: ' Hold it. ' }, NOW)
    expect(r.exercises[2]).toEqual({ id: 'plank', name: 'Plank', typeId: 'reps', howTo: 'Hold it.', updatedAt: at })
    expect(d.exercises[2].name).toBe('Plank on the knees')
  })
  it('delete-exercise', () => {
    const d = sampleData()
    const r = deleteExercise(d, 'squat', NOW)
    expect(r.exercises[0]).toMatchObject({ id: 'squat', deleted: true, updatedAt: at })
    expect(r.plans[0].items.map((i: PlanItem) => i.id)).toEqual(['i2', 'i3'])
    expect(r.plans[0].updatedAt).toBe(at)
    expect(r.plans[1]).toBe(d.plans[1])
    expect(r.logs).toEqual(d.logs)
    expect(d.plans[0].items).toHaveLength(4)
  })
})
