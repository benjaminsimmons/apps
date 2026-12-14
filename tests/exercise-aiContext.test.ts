import { describe, expect, it } from 'vitest'
import { exerciseContext } from '../src/exercise/aiContext.ts'
import { emptyExerciseData } from '../src/exercise/types.ts'
import { sampleData } from './exercise-fixtures.ts'

describe('exercise aiContext', () => {
  it('parts: live plans, types and exercises, and logs from the last four weeks', () => {
    const data = sampleData()
    data.plans = data.plans.map((p) => (p.id === 'plan2' ? { ...p, deleted: true } : p))
    const parts = exerciseContext(data, '2027-01-24')
    expect(parts.map((p) => p.label)).toEqual(['My plans', 'My exercises', 'My logs from the last four weeks'])
    expect(JSON.parse(parts[0].text)).toEqual([data.plans[0]])
    expect(JSON.parse(parts[1].text)).toEqual({ types: data.types, exercises: data.exercises })
    expect((JSON.parse(parts[2].text) as { id: string }[]).map((l) => l.id)).toEqual(['l2', 'l3', 'l4'])
  })
  it('empty: nothing to share gives blank texts', () => {
    expect(exerciseContext(emptyExerciseData(), '2027-01-04').map((p) => p.text)).toEqual(['', '', ''])
  })
})
