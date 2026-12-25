import { describe, expect, it } from 'vitest'
import { sendData, sendName } from '../src/exercise/send.ts'
import { exportJson, parseJson } from '../src/exercise/transfer.ts'
import { emptyExerciseData } from '../src/exercise/types.ts'
import { sampleData } from './exercise-fixtures.ts'

describe('exercise send', () => {
  it('send-plans, send-exercises, send-types, send-rest', () => {
    const data = sampleData()
    const plan = data.plans.find((p) => p.id === 'plan1')!
    const sent = sendData(data, { exerciseIds: ['curl', 'nope'], planIds: ['plan1'] })
    expect(sent.version).toBe(1)
    expect(sent.logs).toEqual([])
    expect(sent.plans).toEqual([{ ...plan, active: false }])
    expect(sent.exercises.map((e) => e.id)).toEqual(['squat', 'pushup', 'plank', 'curl'])
    expect(sent.types.map((t) => t.id)).toEqual(['reps', 'hold', 'weights'])
    expect(parseJson(exportJson(sent))).toEqual(sent)
  })
  it('send-rest: deleted records and unknown ids are left out', () => {
    const data = sampleData()
    data.exercises = data.exercises.map((e) => (e.id === 'walk' ? { ...e, deleted: true } : e))
    expect(sendData(data, { exerciseIds: ['walk', 'x'], planIds: ['y'] })).toEqual({ ...emptyExerciseData() })
  })
  it('send-name', () => {
    const data = sampleData()
    expect(sendName(sendData(data, { exerciseIds: ['curl'], planIds: ['plan1'] }), 'Ben')).toBe('1 plan and 4 exercises from Ben.json')
    expect(sendName(sendData(data, { exerciseIds: ['curl'], planIds: [] }), ' ')).toBe('1 exercise.json')
    expect(sendName(emptyExerciseData(), 'Ben')).toBe('Nothing from Ben.json')
  })
})
