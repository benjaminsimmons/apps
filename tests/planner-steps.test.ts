import { describe, expect, it } from 'vitest'
import { MAX_STEPS, addStep, deleteStep, toggleStep } from '../src/planner/steps.ts'
import { T1, sampleData, sampleTask } from './planner-fixtures.ts'

const one = () => sampleData([sampleTask('a', 'tasks', { steps: [{ id: 's1', title: 'Pack', done: false }] })])

describe('planner steps', () => {
  it('add-step', () => {
    const r = addStep(one(), 'a', '  Book taxi ', 's2', T1)
    expect(r.tasks[0].steps).toEqual([{ id: 's1', title: 'Pack', done: false }, { id: 's2', title: 'Book taxi', done: false }])
    expect(() => addStep(one(), 'a', ' ', 's3', T1)).toThrow('Write what the task is.')
  })
  it('step-limit', () => {
    const steps = Array.from({ length: MAX_STEPS }, (_, i) => ({ id: `s${i}`, title: 'x', done: false }))
    const d = sampleData([sampleTask('a', 'tasks', { steps })])
    expect(() => addStep(d, 'a', 'one more', 'z', T1)).toThrow('A task can have at most 50 steps.')
  })
  it('toggle-step', () => {
    const r = toggleStep(one(), 'a', 's1', T1)
    expect(r.tasks[0].steps[0].done).toBe(true)
    expect(toggleStep(r, 'a', 's1', T1).tasks[0].steps[0].done).toBe(false)
  })
  it('delete-step', () => {
    expect(deleteStep(one(), 'a', 's1', T1).tasks[0].steps).toEqual([])
  })
  it('touch', () => {
    expect(toggleStep(one(), 'a', 's1', T1).tasks[0].updatedAt).toBe(T1.toISOString())
  })
  it('unknown-no-op', () => {
    const d = one()
    expect(toggleStep(d, 'zzz', 's1', T1)).toBe(d)
    expect(toggleStep(d, 'a', 'zzz', T1)).toBe(d)
    expect(deleteStep(d, 'a', 'zzz', T1)).toBe(d)
    expect(addStep(d, 'zzz', 'x', 's9', T1)).toBe(d)
  })
  it('never-mutates', () => {
    const d = one()
    const copy = structuredClone(d)
    addStep(d, 'a', 'x', 's2', T1)
    toggleStep(d, 'a', 's1', T1)
    deleteStep(d, 'a', 's1', T1)
    expect(d).toEqual(copy)
  })
})
