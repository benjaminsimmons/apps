import { describe, expect, it } from 'vitest'
import { MAX_STEPS, addStep, deleteStep, moveStep, orderSteps, toggleStep } from '../src/planner/steps.ts'
import { T1, sampleData, sampleTask } from './planner-fixtures.ts'
import type { Step } from '../src/planner/types.ts'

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
  it('move-step', () => {
    const d = sampleData([sampleTask('a', 'tasks', { steps: [{ id: 's1', title: 'Pack', done: false }, { id: 's2', title: 'Go', done: false }] })])
    const out = moveStep(d, 'a', 's2', 'up', T1)
    expect(out.tasks[0].steps.map((s: Step) => s.id)).toEqual(['s2', 's1'])
    expect(out.tasks[0].updatedAt).toBe(T1.toISOString())
    expect(moveStep(d, 'a', 's1', 'up', T1)).toBe(d)
    expect(moveStep(d, 'a', 's2', 'down', T1)).toBe(d)
  })
  it('order-steps', () => {
    const d = sampleData([sampleTask('a', 'tasks', { steps: [{ id: 's1', title: 'Pack', done: false }, { id: 's2', title: 'Go', done: false }, { id: 's3', title: 'Rest', done: true }] })])
    expect(orderSteps(d, 'a', ['s3', 's1', 's2'], T1).tasks[0].steps.map((s: Step) => s.id)).toEqual(['s3', 's1', 's2'])
    expect(() => orderSteps(d, 'a', ['s1', 's2'], T1)).toThrow('Name each step once.')
    expect(() => orderSteps(d, 'a', ['s1', 's1', 's2'], T1)).toThrow('Name each step once.')
  })
})
