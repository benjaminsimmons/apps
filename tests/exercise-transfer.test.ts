import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { BAD_BACKUP, exportJson, mergeData, parseJson } from '../src/exercise/transfer.ts'
import { ExerciseError, emptyExerciseData } from '../src/exercise/types.ts'
import { NOW, sampleData, sampleExercise, samplePlan } from './exercise-fixtures.ts'

const bad = (value: unknown): void => {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  try { parseJson(text) } catch (e) {
    expect(e instanceof ExerciseError).toBe(true)
    expect((e as Error).message).toBe(BAD_BACKUP)
    return
  }
  throw new Error('expected BAD_BACKUP for ' + text)
}
const good = (): Record<string, unknown> => JSON.parse(exportJson(sampleData())) as Record<string, unknown>

describe('exercise transfer', () => {
  it('export', () => {
    expect(exportJson(sampleData())).toBe(JSON.stringify(sampleData(), null, 2))
  })
  it('parse', () => {
    expect(parseJson(exportJson(emptyExerciseData()))).toEqual(emptyExerciseData())
    expect(parseJson(JSON.stringify({ ...good(), note: 'ignored' }))).toEqual(sampleData())
  })
  it('parse-check', () => {
    bad('junk')
    bad(null)
    bad([])
    bad({ ...good(), version: 2 })
    bad({ ...good(), logs: {} })
    bad({ version: 1, types: [], exercises: [], plans: [] })
    const d = sampleData()
    const type = d.types[0]
    bad({ ...good(), types: [{ ...type, name: 3 }] })
    bad({ ...good(), types: [{ ...type, measures: ['reps', 'minutes'] }] })
    bad({ ...good(), types: [{ ...type, measures: 'reps' }] })
    bad({ ...good(), types: [{ ...type, deleted: 'no' }] })
    const ex = d.exercises[0]
    bad({ ...good(), exercises: [{ ...ex, howTo: null }] })
    bad({ ...good(), exercises: [{ ...ex, typeId: undefined }] })
    bad({ ...good(), exercises: [{ ...ex, updatedAt: 5 }] })
    const plan = d.plans[0]
    const item = plan.items[0]
    bad({ ...good(), plans: [{ ...plan, active: 'yes' }] })
    bad({ ...good(), plans: [{ ...plan, items: [{ ...item, day: 'monday' }] }] })
    bad({ ...good(), plans: [{ ...plan, items: [{ ...item, sets: '2' }] }] })
    bad({ ...good(), plans: [{ ...plan, items: [{ ...item, target: null }] }] })
    bad({ ...good(), plans: [{ ...plan, items: [{ ...item, target: [10] }] }] })
    bad({ ...good(), plans: [{ ...plan, items: [{ ...item, target: { minutes: 10 } }] }] })
    bad({ ...good(), plans: [{ ...plan, items: [{ ...item, target: { reps: '10' } }] }] })
    bad({ ...good(), plans: [{ ...plan, items: [null] }] })
    const log = d.logs[0]
    bad({ ...good(), logs: [{ ...log, date: 20261228 }] })
    bad({ ...good(), logs: [{ ...log, sets: [{ reps: 8 }, null] }] })
    bad({ ...good(), logs: [{ ...log, sets: { reps: 8 } }] })
    bad({ ...good(), logs: [{ ...log, exerciseId: null }] })
    expect(parseJson(JSON.stringify({ ...good(), logs: [{ ...log, deleted: true }] })).logs[0].deleted).toBe(true)
  })
  it('no-any', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/transfer.ts', import.meta.url)), 'utf8')
    expect(source).not.toMatch(/:\s*any\b|<any>|\bas any\b/)
    expect(parseJson(exportJson(sampleData())).plans[0].items[0].day).toBe('mon')
  })
  it('round-trip', () => {
    const d = sampleData()
    d.plans.push(samplePlan({ id: 'p3', deleted: true, items: [] }))
    expect(parseJson(exportJson(d))).toEqual(d)
  })
  it('merge', () => {
    const mine = sampleData()
    const theirs = sampleData()
    theirs.exercises = [sampleExercise('squat', 'Sit to stand', 'reps', { updatedAt: NOW.toISOString() }), sampleExercise('lunge', 'Lunge', 'reps')]
    theirs.logs = []
    const r = mergeData(mine, theirs)
    expect(r.version).toBe(1)
    expect(r.exercises.map((e) => e.name)).toEqual(['Sit to stand', 'Wall push-up', 'Plank on the knees', 'Dumbbell curl', 'Brisk walk', 'Lunge'])
    expect(r.logs).toEqual(mine.logs)
    expect(r.types).toEqual(mine.types)
    expect(r.plans).toEqual(mine.plans)
  })
  it('optional-fields', () => {
    const data = sampleData()
    data.exercises[0] = { ...data.exercises[0], equipment: 'a chair', muscles: ['legs', 'bottom'], videoUrl: 'https://example.test/squat', notes: 'Slow down.' }
    data.plans[0] = { ...data.plans[0], goal: 'stronger knees', start: '2027-01-04', prompt: 'Three short sessions a week.' }
    data.logs[0] = { ...data.logs[0], effort: 7, notes: 'Felt good.' }
    expect(parseJson(exportJson(data))).toEqual(data)
    const withExercise = (extra: Record<string, unknown>) => { const g = good(); (g.exercises as Record<string, unknown>[])[0] = { ...(g.exercises as Record<string, unknown>[])[0], ...extra }; return g }
    const withPlan = (extra: Record<string, unknown>) => { const g = good(); (g.plans as Record<string, unknown>[])[0] = { ...(g.plans as Record<string, unknown>[])[0], ...extra }; return g }
    const withLog = (extra: Record<string, unknown>) => { const g = good(); (g.logs as Record<string, unknown>[])[0] = { ...(g.logs as Record<string, unknown>[])[0], ...extra }; return g }
    bad(withExercise({ equipment: 3 }))
    bad(withExercise({ muscles: 'legs' }))
    bad(withExercise({ muscles: [1] }))
    bad(withExercise({ videoUrl: false }))
    bad(withExercise({ links: 'https://example.test' }))
    bad(withExercise({ links: [null] }))
    bad(withExercise({ links: [{ name: 'No address' }] }))
    bad(withExercise({ links: [{ url: 'https://example.test', name: 3 }] }))
    bad(withExercise({ notes: null }))
    bad(withPlan({ goal: 1 }))
    bad(withPlan({ start: 20270104 }))
    bad(withPlan({ prompt: [] }))
    bad(withLog({ effort: 0 }))
    bad(withLog({ effort: 11 }))
    bad(withLog({ effort: 6.5 }))
    bad(withLog({ notes: 2 }))
  })
  it('pages', () => {
    const page = { id: 'pg1', updatedAt: '2027-01-01T00:00:00.000Z', name: 'My chart', html: '<html></html>', savedOn: '2027-01-01' }
    expect('pages' in parseJson(exportJson(sampleData()))).toBe(false)
    const d = { ...sampleData(), pages: [page, { ...page, id: 'pg2', deleted: true }] }
    expect(parseJson(exportJson(d))).toEqual(d)
    for (const wrong of [{ html: 3 }, { name: null }, { savedOn: 1 }, { deleted: 'yes' }]) bad({ ...good(), pages: [{ ...page, ...wrong }] })
    bad({ ...good(), pages: 'my chart' })
    const later = { ...page, updatedAt: NOW.toISOString(), name: 'Renamed' }
    expect(mergeData({ ...sampleData(), pages: [page] }, { ...sampleData(), pages: [later] }).pages).toEqual([later])
    expect(mergeData(sampleData(), { ...sampleData(), pages: [page] }).pages).toEqual([page])
    expect('pages' in mergeData(sampleData(), sampleData())).toBe(false)
  })
})
