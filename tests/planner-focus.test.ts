import { describe, expect, it } from 'vitest'
import { MAX_GOAL, addArea, addPlan, currentPlan, setPlanDates, deleteArea, daysLeft, finishPlan, liveAreas, openPlans, orderAreas, planProgress, renameArea, runningPlans, setAreaArchived, setExtras, setMoveButtons } from '../src/planner/focus.ts'
import { T0, T1, sampleData, sampleTask } from './planner-fixtures.ts'
import type { Area, FocusPlan } from '../src/planner/types.ts'

const iso = T1.toISOString()
const withPlan = () => {
  const d = addPlan(sampleData([
    sampleTask('a', 'tasks', { focusId: 'p1' }),
    sampleTask('b', 'tasks', { focusId: 'p1', done: true }),
    sampleTask('c', 'tasks', { focusId: 'p1', deleted: true }),
    sampleTask('d', 'tasks'),
  ]), 'Spring clean', 'Clear the garage', '2027-03-01', '2027-03-14', 'p1', T1)
  return d
}

describe('planner focus', () => {
  it('extras', () => {
    expect(setExtras(sampleData(), true).settings.extras).toBe(true)
  })
  it('move-buttons', () => {
    expect(setMoveButtons(sampleData(), true).settings.moveButtons).toBe(true)
    expect(setMoveButtons(sampleData(), false).settings.moveButtons).toBe(false)
  })
  it('area-archived', () => {
    const d = addArea(sampleData(), 'Old', 'old', T1)
    const later = new Date(T1.getTime() + 1000)
    const on = setAreaArchived(d, 'old', true, later)
    expect(on.areas[0]).toMatchObject({ id: 'old', archived: true, updatedAt: later.toISOString() })
    expect('archived' in setAreaArchived(on, 'old', false, later).areas[0]).toBe(false)
    expect(setAreaArchived(d, 'missing', true, later)).toBe(d)
  })
  it('add-area', () => {
    const d = addArea(sampleData(), ' Home ', 'h', T1)
    expect(d.areas).toEqual([{ id: 'h', name: 'Home', updatedAt: iso }])
    expect(() => addArea(d, 'home', 'x', T1)).toThrow('You already have an area called "Home".')
    expect(() => addArea(d, '', 'x', T1)).toThrow('Give the area a name.')
  })
  it('delete-area', () => {
    const d = addArea(sampleData(), 'Home', 'h', T1)
    d.lists[1] = { ...d.lists[1], areaId: 'h' }
    const r = deleteArea(d, 'h', T1)
    expect(r.areas[0]).toMatchObject({ deleted: true, updatedAt: iso })
    expect(r.lists[1]).toMatchObject({ areaId: null, updatedAt: iso })
    expect(deleteArea(d, 'zzz', T1)).toBe(d)
  })
  it('rename-area', () => {
    const d = addArea(addArea(sampleData(), 'Home', 'h', T0), 'Work', 'w', T0)
    const r = renameArea(d, 'h', ' House ', T1)
    expect(r.areas[0]).toEqual({ id: 'h', name: 'House', updatedAt: iso })
    expect(r.areas[1]).toBe(d.areas[1])
    expect(renameArea(d, 'h', 'home', T1).areas[0].name).toBe('home')
    expect(() => renameArea(d, 'h', 'work', T1)).toThrow('You already have an area called "Work".')
    expect(() => renameArea(d, 'h', ' ', T1)).toThrow('Give the area a name.')
    expect(renameArea(d, 'zzz', 'X', T1)).toBe(d)
  })
  it('order-areas', () => {
    const d = addArea(addArea(addArea(sampleData(), 'Home', 'h', T0), 'Work', 'w', T0), 'Fun', 'f', T0)
    const r = orderAreas(d, ['f', 'h'], T1)
    expect(liveAreas(r).map((a: Area) => a.id)).toEqual(['f', 'h', 'w'])
    expect(r.areas.find((a: Area) => a.id === 'f')).toMatchObject({ rank: 1, updatedAt: iso })
    const again = orderAreas(r, ['f', 'h'], new Date('2030-01-01T00:00:00.000Z'))
    expect(again.areas.find((a: Area) => a.id === 'h')?.updatedAt).toBe(iso)
    expect(() => orderAreas(d, ['zzz'], T1)).toThrow('That area no longer exists.')
    expect(() => orderAreas(d, ['h', 'h'], T1)).toThrow('Name each area once.')
  })
  it('live-areas', () => {
    const d = addArea(addArea(addArea(sampleData(), 'Home', 'h', T0), 'Work', 'w', T0), 'Fun', 'f', T0)
    d.areas[1] = { ...d.areas[1], rank: 1 }
    d.areas[2] = { ...d.areas[2], deleted: true }
    expect(liveAreas(d).map((a: Area) => a.id)).toEqual(['w', 'h'])
    expect(liveAreas(d)).not.toBe(d.areas)
  })
  it('plan-dates', () => {
    const d = withPlan()
    const r = setPlanDates(d, 'p1', '2027-03-05', '2027-03-20', T1)
    expect(r.plans[0]).toMatchObject({ start: '2027-03-05', end: '2027-03-20', updatedAt: iso })
    expect(r.tasks).toBe(d.tasks)
    expect(() => setPlanDates(d, 'p1', '2027-02-30', '2027-03-20', T1)).toThrow('Choose real start and end dates.')
    expect(() => setPlanDates(d, 'p1', '2027-03-20', '2027-03-05', T1)).toThrow('The end date must be on or after the start date.')
    expect(setPlanDates(d, 'zzz', '2027-03-05', '2027-03-20', T1)).toBe(d)
  })
  it('add-plan', () => {
    const d = withPlan()
    expect(d.plans).toEqual([{ id: 'p1', name: 'Spring clean', goal: 'Clear the garage', start: '2027-03-01', end: '2027-03-14', finished: false, updatedAt: iso }])
    const s = sampleData()
    expect(() => addPlan(s, '', 'g', '2027-03-01', '2027-03-02', 'x', T1)).toThrow('Give the Focus plan a name.')
    expect(() => addPlan(d, 'spring CLEAN', 'g', '2027-03-01', '2027-03-02', 'x', T1)).toThrow('You already have a Focus plan called "Spring clean".')
    expect(() => addPlan(s, 'P', 'x'.repeat(MAX_GOAL + 1), '2027-03-01', '2027-03-02', 'x', T1)).toThrow('Goals can be at most 300 characters.')
    expect(() => addPlan(s, 'P', 'g', '', '2027-03-02', 'x', T1)).toThrow('Choose real start and end dates.')
    expect(() => addPlan(s, 'P', 'g', '2027-03-05', '2027-03-02', 'x', T1)).toThrow('The end date must be on or after the start date.')
    expect(addPlan(s, 'P', '  g  ', '2027-03-05', '2027-03-05', 'x', T1).plans[0].goal).toBe('g')
  })
  it('finish-plan', () => {
    const r = finishPlan(withPlan(), 'p1', T1)
    expect(r.plans[0]).toMatchObject({ finished: true, updatedAt: iso })
    expect(r.tasks.map((t: { focusId: string | null }) => t.focusId)).toEqual([null, 'p1', 'p1', null])
    const d = withPlan()
    expect(finishPlan(d, 'zzz', T1)).toBe(d)
  })
  it('current-plan', () => {
    const d = addPlan(withPlan(), 'Later', '', '2027-04-01', '2027-04-10', 'p2', T1)
    expect(currentPlan(d, '2027-03-05')?.id).toBe('p1')
    expect(currentPlan(finishPlan(d, 'p1', T1), '2027-03-05')?.id).toBe('p2')
    expect(currentPlan(sampleData(), '2027-03-05')).toBeNull()
  })
  it('open-plans', () => {
    let d = addPlan(sampleData(), 'A', '', '2027-03-05', '2027-03-09', 'a', T1)
    d = addPlan(d, 'B', '', '2027-03-01', '2027-03-09', 'b', T1)
    d = addPlan(d, 'C', '', '2027-03-01', '2027-03-09', 'c', T1)
    d = addPlan(d, 'D', '', '2027-02-01', '2027-03-09', 'd', T1)
    d = finishPlan(d, 'd', T1)
    d = { ...d, plans: [...d.plans, { id: 'e', name: 'E', goal: '', start: '2027-01-01', end: '2027-01-02', finished: false, deleted: true, updatedAt: iso }] }
    expect(openPlans(d).map((p: FocusPlan) => p.id)).toEqual(['b', 'c', 'a'])
    expect(openPlans(sampleData())).toEqual([])
  })
  it('running-plans', () => {
    let d = addPlan(sampleData(), 'Now', '', '2027-03-01', '2027-03-09', 'a', T1)
    d = addPlan(d, 'Later', '', '2027-04-01', '2027-04-09', 'b', T1)
    d = addPlan(d, 'Today', '', '2027-03-02', '2027-03-09', 'c', T1)
    expect(runningPlans(d, '2027-03-02').map((p: FocusPlan) => p.id)).toEqual(['a', 'c'])
    expect(runningPlans(d, '2027-02-01')).toEqual([])
  })
  it('days-left', () => {
    const plan = withPlan().plans[0]
    expect(daysLeft(plan, '2027-03-02')).toBe('12 days left')
    expect(daysLeft(plan, '2027-03-13')).toBe('1 day left')
    expect(daysLeft(plan, '2027-03-14')).toBe('Ends today')
    expect(daysLeft(plan, '2027-03-15')).toBe('Past its end date')
    expect(daysLeft({ ...plan, end: '2027-04-01' }, '2027-03-25')).toBe('7 days left')
  })
  it('progress', () => {
    expect(planProgress(withPlan(), 'p1')).toEqual({ done: 1, total: 2 })
  })
  it('never-mutates', () => {
    const d = withPlan()
    const copy = structuredClone(d)
    finishPlan(d, 'p1', T1)
    addArea(d, 'Work', 'w', T1)
    expect(d).toEqual(copy)
  })
})
