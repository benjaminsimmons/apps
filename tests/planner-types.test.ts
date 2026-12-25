import { describe, expect, it } from 'vitest'
import type { Area, FocusPlan, PlannerList, RepeatRule, Settings, Task, TaskLayout } from '../src/planner/types.ts'
import { sampleTask } from './planner-fixtures.ts'

// The type checker is the real test here: a field missing from Task fails to compile.
describe('planner types', () => {
  it('task-fields', () => {
    const t: Task = sampleTask('a', 'tasks', { estimate: 'M', tokenEstimate: 10, tokensActual: 12, importantRank: 2 })
    expect([t.estimate, t.tokenEstimate, t.tokensActual, t.importantRank]).toEqual(['M', 10, 12, 2])
  })
  it('move-buttons-and-archived', () => {
    const settings: Settings = { extras: true, moveButtons: true }
    const area: Area = { id: 'old', name: 'Old', updatedAt: '2027-01-01T00:00:00.000Z', archived: true }
    expect([settings.moveButtons, area.archived]).toEqual([true, true])
  })
  it('area-rank', () => {
    const area: Area = { id: 'w', name: 'Work', updatedAt: '2027-01-01T00:00:00.000Z', rank: 2 }
    expect(area.rank).toBe(2)
  })
  it('layout-fields', () => {
    const layout: TaskLayout = { id: 'c', name: 'Checklist', fields: ['notes', 'steps'] }
    const settings: Settings = { extras: false, layouts: [layout] }
    const list: PlannerList = { id: 'l', name: 'Home', areaId: null, updatedAt: '2027-03-01T00:00:00.000Z', layoutId: 'c' }
    expect([settings.layouts?.[0].fields, list.layoutId]).toEqual([['notes', 'steps'], 'c'])
  })
  it('repeat-rule', () => {
    const rule: RepeatRule = { every: 2, unit: 'weeks', days: [1, 3] }
    const t: Task = sampleTask('a', 'tasks', { repeat: 'custom', repeatRule: rule })
    expect([t.repeat, t.repeatRule?.every]).toEqual(['custom', 2])
  })
  it('list-sort', () => {
    const list: PlannerList = { id: 'l', name: 'Home', areaId: null, updatedAt: '2027-03-01T00:00:00.000Z', sort: 'due' }
    const own: PlannerList = { ...list, sort: null }
    expect([list.sort, own.sort]).toEqual(['due', null])
  })
  it('sprint-review ("Planner: a sprint review page for a Focus plan"): a task can have a release note, and a finished plan the tasks it carried over', () => {
    const t: Task = sampleTask('a', 'tasks', { releaseNote: 'The shed has shelves now.' })
    const plan: FocusPlan = { id: 'p', name: 'Spring clean', goal: '', start: '2027-03-01', end: '2027-03-14', finished: true, carried: ['a'], updatedAt: '2027-03-01T00:00:00.000Z' }
    const older: FocusPlan = { ...plan, carried: undefined }
    expect([t.releaseNote, plan.carried, older.carried]).toEqual(['The shed has shelves now.', ['a'], undefined])
  })
})
