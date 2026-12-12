import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { ExerciseError, MEASURES, MEASURE_LABELS, MEASURE_UNITS, WEEKDAYS, WEEKDAY_LABELS, emptyExerciseData } from '../src/exercise/types.ts'

describe('exercise types', () => {
  it('imports', () => {
    const source = readFileSync(fileURLToPath(new URL('../src/exercise/types.ts', import.meta.url)), 'utf8')
    const imports = source.split('\n').filter((line) => line.startsWith('import '))
    expect(imports).toEqual(["import type { Rec } from '../shared/records.ts'", "import type { DateString } from '../shared/dates.ts'"])
    expect(source).toContain('export type { DateString }')
    expect(source).not.toMatch(/type DateString\s*=/)
  })
  it('empty', () => {
    const a = emptyExerciseData()
    expect(a).toEqual({ version: 1, types: [], exercises: [], plans: [], logs: [] })
    a.types.push({ id: 'x', name: 'X', measures: ['reps'], updatedAt: '' })
    expect(emptyExerciseData().types).toEqual([])
  })
  it('error', () => {
    const e = new ExerciseError('x')
    expect(e.message).toBe('x')
    expect(e instanceof Error).toBe(true)
    expect(e instanceof ExerciseError).toBe(true)
  })
  it('constants', () => {
    expect(MEASURES).toEqual(['reps', 'seconds', 'kilograms', 'kilometres'])
    expect(MEASURE_LABELS).toEqual({ reps: 'Reps', seconds: 'Seconds', kilograms: 'Kilograms', kilometres: 'Kilometres' })
    expect(MEASURE_UNITS).toEqual({ reps: 'reps', seconds: 's', kilograms: 'kg', kilometres: 'km' })
    expect(WEEKDAYS).toEqual(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])
    expect(WEEKDAYS.map((d) => WEEKDAY_LABELS[d])).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])
  })
})
