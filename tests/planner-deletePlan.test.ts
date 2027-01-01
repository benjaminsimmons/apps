import { describe, expect, it } from 'vitest'
import { addPlan, deletePlan, finishPlan } from '../src/planner/focus.ts'
import { planActions } from '../src/planner/planActions.ts'
import { mergeData } from '../src/planner/transfer.ts'
import { actionRun } from './planner-action-run.ts'
import { T0, T1, sampleData, sampleTask } from './planner-fixtures.ts'

const planned = () => {
  const d = addPlan(sampleData([
    sampleTask('open', 'tasks', { focusId: 'p' }),
    sampleTask('done', 'shop', { focusId: 'p', done: true }),
    sampleTask('gone', 'tasks', { focusId: 'p', deleted: true }),
    sampleTask('other', 'tasks', { focusId: 'q' }),
    sampleTask('none', 'tasks'),
  ]), 'Spring', 'Tidy', '2027-03-01', '2027-03-14', 'p', T0)
  return addPlan(d, 'Summer', '', '2027-04-01', '2027-04-14', 'q', T0)
}

describe('planner deletePlan', () => {
  it('open: the plan is marked deleted and its open and done tasks leave it, otherwise unchanged', () => {
    const d = planned()
    const r = deletePlan(d, 'p', T1)
    const at = T1.toISOString()
    expect(r.plans[0]).toEqual({ ...d.plans[0], deleted: true, updatedAt: at })
    expect(r.tasks[0]).toEqual({ ...d.tasks[0], focusId: null, updatedAt: at })
    expect(r.tasks[1]).toEqual({ ...d.tasks[1], focusId: null, updatedAt: at })
  })
  it('untouched: other plans, their tasks and deleted tasks stay as they were', () => {
    const d = planned()
    const r = deletePlan(d, 'p', T1)
    expect(r.plans).toHaveLength(2)
    expect(r.plans[1]).toEqual(d.plans[1])
    expect(r.tasks).toHaveLength(5)
    expect(r.tasks.slice(2)).toEqual(d.tasks.slice(2))
    expect(r.lists).toEqual(d.lists)
  })
  it('finished: a finished plan can be deleted, and its done tasks leave it', () => {
    const r = deletePlan(finishPlan(planned(), 'p', T0), 'p', T1)
    expect(r.plans[0]).toMatchObject({ finished: true, deleted: true, updatedAt: T1.toISOString() })
    expect(r.tasks[1]).toMatchObject({ focusId: null, done: true })
  })
  it('no-tasks: a plan with no tasks can be deleted', () => {
    const d = addPlan(sampleData(), 'Empty', '', '2027-03-01', '2027-03-14', 'e', T0)
    expect(deletePlan(d, 'e', T1).plans[0].deleted).toBe(true)
  })
  it('missing: a missing or already deleted plan changes nothing', () => {
    const empty = sampleData()
    expect(deletePlan(empty, 'p', T1)).toBe(empty)
    const d = planned()
    expect(deletePlan(d, 'missing', T1)).toBe(d)
    const once = deletePlan(d, 'p', T0)
    expect(deletePlan(once, 'p', T1)).toBe(once)
  })
  it('never-mutates', () => {
    const d = planned()
    const before = structuredClone(d)
    deletePlan(d, 'p', T1)
    expect(d).toEqual(before)
  })
  it('merge: an older copy does not bring the plan back, either way round', () => {
    const old = planned()
    const r = deletePlan(old, 'p', T1)
    for (const merged of [mergeData(old, r), mergeData(r, old)]) {
      expect(merged.plans.find((p) => p.id === 'p')?.deleted).toBe(true)
      expect(merged.tasks.find((t) => t.id === 'open')?.focusId).toBeNull()
      expect(merged.tasks.find((t) => t.id === 'done')?.focusId).toBeNull()
    }
  })
  it('name: the name of a deleted plan can be used again', () => {
    const r = addPlan(deletePlan(planned(), 'p', T1), 'Spring', '', '2027-05-01', '2027-05-02', 'new', T1)
    expect(r.plans.filter((p) => !p.deleted).map((p) => p.id)).toEqual(['q', 'new'])
  })
  it('action: deletes the plan and says it was done', () => {
    const { h, run, newId } = actionRun(planned(), T1)
    expect(planActions(run, newId).deletePlan('p')).toBe(true)
    expect(h.data.plans[0].deleted).toBe(true)
    expect(h.data.tasks[0].focusId).toBeNull()
  })
})
