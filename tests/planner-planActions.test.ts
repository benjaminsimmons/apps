import { describe, expect, it } from 'vitest'
import { planActions } from '../src/planner/planActions.ts'
import { actionRun } from './planner-action-run.ts'
import { T1, sampleData } from './planner-fixtures.ts'

describe('planner planActions', () => {
  it('areas', () => {
    const { h, run, newId } = actionRun(sampleData(), T1)
    const a = planActions(run, newId)
    a.addArea('Home')
    a.renameArea('id1', 'House')
    a.areaArchived('id1', true)
    expect(h.data.areas[0]).toMatchObject({ id: 'id1', name: 'House', archived: true })
  })
  it('plans-settings', () => {
    const { h, run, newId } = actionRun(sampleData(), T1)
    const a = planActions(run, newId)
    expect(a.addPlan('Spring', '', '2027-03-01', '2027-03-14')).toBe(true)
    a.planDates('id1', '2027-03-02', '2027-03-20')
    a.finishPlan('id1')
    expect(h.data.plans[0]).toMatchObject({ start: '2027-03-02', end: '2027-03-20', finished: true })
    expect(a.planDetails('id1', 'Summer', 'Paint')).toBe(true)
    expect(a.reopenPlan('id1')).toBe(true)
    expect(h.data.plans[0]).toMatchObject({ name: 'Summer', goal: 'Paint', finished: false })
    a.extras(true)
    a.moveButtons(true)
    expect(h.data.settings).toMatchObject({ extras: true, moveButtons: true })
  })
})
