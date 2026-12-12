import { describe, expect, it } from 'vitest'
import { ExerciseError, MEASURES, MEASURE_LABELS, MEASURE_UNITS, WEEKDAYS, WEEKDAY_LABELS, emptyExerciseData } from '../src/exercise/types.ts'

describe('exercise types', () => {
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
