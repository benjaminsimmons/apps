import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { NO_EXERCISE } from '../src/exercise/library.ts'
import { LOG_AMOUNT, LOG_DATE, LOG_NO_SETS, NO_LOG, addLog, deleteLog, type LogInput } from '../src/exercise/log.ts'
import { ExerciseError, type ExerciseData } from '../src/exercise/types.ts'
import { NOW, sampleData } from './exercise-fixtures.ts'

const at = NOW.toISOString()
const fails = (f: () => unknown, message: string): void => {
  try { f() } catch (e) {
    expect(e instanceof ExerciseError, message).toBe(true)
    expect((e as Error).message).toBe(message)
    return
  }
  throw new Error('expected ' + message)
}
const curls: LogInput = { date: '2027-01-05', exerciseId: 'curl', sets: [{ reps: 10, kilograms: 5 }, { reps: 8, kilograms: 5 }] }

describe('exercise log', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/log.ts', import.meta.url)), 'utf8')
    const froms = [...source.matchAll(/ from '([^']+)'/g)].map((m) => m[1])
    expect([...new Set(froms)].sort()).toEqual(['../planner/dates.ts', '../shared/records.ts', './library.ts', './types.ts'])
  })
  it('check-date', () => {
    const d = sampleData()
    fails(() => addLog(d, { ...curls, date: '5 Jan', exerciseId: 'nope', sets: [] }, NOW, 'x'), LOG_DATE)
    fails(() => addLog(d, { ...curls, date: '2027-02-30' }, NOW, 'x'), LOG_DATE)
  })
  it('check-exercise', () => {
    const d = sampleData()
    fails(() => addLog(d, { ...curls, exerciseId: 'nope', sets: [] }, NOW, 'x'), NO_EXERCISE)
    const gone: ExerciseData = { ...d, exercises: d.exercises.map((e) => (e.id === 'curl' ? { ...e, deleted: true } : e)) }
    fails(() => addLog(gone, curls, NOW, 'x'), NO_EXERCISE)
  })
  it('check-sets', () => {
    const d = sampleData()
    fails(() => addLog(d, { ...curls, sets: [{ reps: 0 }] }, NOW, 'x'), LOG_AMOUNT)
    fails(() => addLog(d, { ...curls, sets: [{ reps: 5, kilograms: Number.NaN }] }, NOW, 'x'), LOG_AMOUNT)
    fails(() => addLog(d, { ...curls, sets: [] }, NOW, 'x'), LOG_NO_SETS)
    fails(() => addLog(d, { ...curls, sets: [{}, { seconds: 30 }] }, NOW, 'x'), LOG_NO_SETS)
    const r = addLog(d, { ...curls, sets: [{ seconds: 30 }, { kilograms: 5, reps: 10, kilometres: -1 }] }, NOW, 'x')
    expect(r.logs.at(-1)?.sets).toEqual([{ reps: 10, kilograms: 5 }])
    expect(Object.keys(r.logs.at(-1)?.sets[0] ?? {})).toEqual(['reps', 'kilograms'])
    const noType: ExerciseData = { ...d, types: d.types.map((t) => (t.id === 'weights' ? { ...t, deleted: true } : t)) }
    fails(() => addLog(noType, curls, NOW, 'x'), LOG_NO_SETS)
  })
  it('add', () => {
    const d = sampleData()
    const r = addLog(d, curls, NOW, 'log9')
    expect(r.logs.at(-1)).toEqual({ id: 'log9', date: '2027-01-05', exerciseId: 'curl', sets: [{ reps: 10, kilograms: 5 }, { reps: 8, kilograms: 5 }], updatedAt: at })
    expect(addLog(r, curls, NOW, 'log10').logs).toHaveLength(6)
    expect(d.logs).toHaveLength(4)
  })
  it('delete', () => {
    const d = sampleData()
    fails(() => deleteLog(d, 'nope', NOW), NO_LOG)
    const r = deleteLog(d, 'l2', NOW)
    expect(r.logs[1]).toMatchObject({ id: 'l2', deleted: true, updatedAt: at })
    expect(r.logs[0]).toBe(d.logs[0])
    fails(() => deleteLog(r, 'l2', NOW), NO_LOG)
  })
})
