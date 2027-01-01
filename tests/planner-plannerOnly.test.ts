import { describe, expect, it } from 'vitest'
import { plannerActions } from '../src/planner/actions.ts'
import { setCoding, setDevAreas } from '../src/planner/codingSetting.ts'
import { builderListIds, newListArea, plannerOnly, plansFor, sprintIds } from '../src/planner/plannerOnly.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'

// "Planner: show development areas only in App Builder".
const stamp = T0.toISOString()
const plan = (id: string) => ({ id, name: id, goal: '', start: '2027-01-01', end: '2027-01-31', updatedAt: stamp }) as PlannerData['plans'][number]
function mixed(): PlannerData {
  const data = sampleData([
    sampleTask('code', 'tasks', { focusId: 'sprint' }), sampleTask('fix', 'tasks', { focusId: 'both' }), sampleTask('tax', 'shop', { focusId: 'both' }),
  ])
  return {
    ...data,
    settings: { ...data.settings, extras: true },
    areas: [{ id: 'apps', name: 'Apps', updatedAt: stamp }, { id: 'home', name: 'Home', updatedAt: stamp }],
    lists: data.lists.map((l) => ({ ...l, areaId: l.id === 'tasks' ? 'apps' : 'home' })),
    plans: [plan('sprint'), plan('both'), plan('empty')],
  }
}
const chosen = () => setDevAreas(setCoding(mixed(), true, T0), ['apps'], T1)
const ids = (items: { id: string }[]) => items.map((i) => i.id)

describe('plannerOnly', () => {
  it('leaves out the ticked areas, their lists and tasks, and a plan with any of their tasks, which is a sprint', () => {
    const shown = plannerOnly(chosen())
    expect([ids(shown.areas), ids(shown.lists), ids(shown.tasks), ids(shown.plans)]).toEqual([['home'], ['shop'], ['tax'], ['empty']])
  })
  it('leaves out a finished sprint whose tasks are done', () => {
    const data = chosen()
    data.plans[0] = { ...data.plans[0], finished: true }
    data.tasks[0] = { ...data.tasks[0], done: true }
    expect(ids(plannerOnly(data).plans)).toEqual(['empty'])
  })
  it('a deleted task does not keep a plan in Planner', () => {
    const data = chosen()
    data.tasks.push(sampleTask('old', 'shop', { focusId: 'sprint', deleted: true }))
    expect(ids(plannerOnly(data).plans)).not.toContain('sprint')
  })
  it('shows everything until areas are ticked, with Coding with AI off, or with the planning extras off', () => {
    const extrasOff = { ...chosen(), settings: { ...chosen().settings, extras: false } }
    for (const data of [setCoding(mixed(), true, T0), setCoding(chosen(), false, T1), extrasOff, setDevAreas(chosen(), [], T1)]) {
      expect(builderListIds(data).size).toBe(0)
      expect(plannerOnly(data)).toBe(data)
    }
  })
  it('a task added on My Day goes to the first list Planner shows', () => {
    let data = chosen()
    const add = (title: string) => plannerActions((change) => { data = change(data, T1); return true }, () => title).addTask('my-day', null, title)
    add('milk')
    expect(data.tasks.at(-1)).toMatchObject({ title: 'milk', listId: 'shop' })
    data = setDevAreas(data, ['apps', 'home'], T1)
    add('bread')
    expect(data.tasks.at(-1), 'with every list hidden, the first of all').toMatchObject({ title: 'bread', listId: 'tasks' })
  })
  it('a sprint is one started in App Builder, or one with a development task, in it or carried over', () => {
    const data = chosen()
    data.plans[2] = { ...data.plans[2], sprint: true }
    expect([...sprintIds(data)]).toEqual(['sprint', 'both', 'empty'])
    const moved = { ...data, tasks: data.tasks.map((t) => ({ ...t, focusId: null })) }
    expect([...sprintIds(moved)]).toEqual(['empty'])
    moved.plans[0] = { ...moved.plans[0], finished: true, carried: ['code'] }
    moved.plans[1] = { ...moved.plans[1], finished: true, carried: ['tax'] }
    expect([...sprintIds(moved)]).toEqual(['sprint', 'empty'])
  })
  it('a sprint started in App Builder is not in Planner even before any area is ticked', () => {
    const data = mixed()
    data.plans[2] = { ...data.plans[2], sprint: true }
    const shown = plannerOnly(data)
    expect([ids(shown.plans), ids(shown.lists)]).toEqual([['sprint', 'both'], ids(data.lists)])
  })
  it('a task is offered sprints in App Builder and Focus plans in Planner, with the plan it is in', () => {
    const data = chosen()
    expect([ids(plansFor(data, 'builder')), ids(plansFor(data, 'planner'))]).toEqual([['sprint', 'both'], ['empty']])
    expect(ids(plansFor(data, 'planner', 'both'))).toEqual(['both', 'empty'])
  })
  it('a list made in App Builder goes in the first development area, and in none while every list shows', () => {
    expect([newListArea(chosen()), newListArea(mixed())]).toEqual(['apps', null])
  })
  it('a list made in App Builder goes in the first development area as the menu orders them', () => {
    const data = setDevAreas(chosen(), ['apps', 'home'], T1)
    data.areas = [{ ...data.areas[0], rank: 2 }, { ...data.areas[1], rank: 1 }]
    expect(newListArea(data)).toBe('home')
  })
  it('keep: a sprint whose last development task is taken out or deleted stays a sprint', () => {
    for (const change of ['pick', 'save', 'delete'] as const) {
      let data = chosen()
      const actions = plannerActions((c) => { data = c(data, T1); return true }, () => 'x', 'builder')
      if (change === 'pick') actions.pickTask('sprint', 'code', 'out')
      else if (change === 'save') actions.save('code', { focusId: null })
      else actions.deleteTasks(['code'])
      expect([change, data.plans.map((p) => p.sprint)]).toEqual([change, [true, undefined, undefined]])
      expect([...sprintIds(data)]).toEqual(['sprint', 'both'])
    }
  })
  it('keep-not: moving the task to a personal list, or unticking the area, marks nothing', () => {
    let data = chosen()
    const actions = plannerActions((c) => { data = c(data, T1); return true }, () => 'x', 'builder')
    actions.save('code', { listId: 'shop' })
    actions.devAreas(['home'])
    expect(data.plans.some((p) => p.sprint === true)).toBe(false)
  })
  it('keep-deleted: a task deleted long ago marks nothing when another moves away', () => {
    let data = chosen()
    data.tasks.push(sampleTask('old', 'tasks', { focusId: 'sprint', deleted: true }))
    plannerActions((c) => { data = c(data, T1); return true }, () => 'x', 'builder').save('code', { listId: 'shop' })
    expect(data.plans.some((p) => p.sprint === true)).toBe(false)
  })
  it('keep-planner: a development task put in a Focus plan in Planner by mistake, then taken out, leaves it a Focus plan', () => {
    let data = chosen()
    const actions = plannerActions((c) => { data = c(data, T1); return true }, () => 'x')
    actions.save('code', { focusId: 'empty' })
    expect(sprintIds(data).has('empty')).toBe(true)
    actions.save('code', { focusId: null })
    expect(ids(plannerOnly(data).plans)).toContain('empty')
  })
  it('plan-dates: a name that is refused saves no dates either', () => {
    let data = chosen()
    const run = (c: (d: PlannerData, now: Date) => PlannerData) => { try { data = c(data, T1); return true } catch { return false } }
    const actions = plannerActions(run, () => 'x', 'builder')
    expect(actions.planDetails('sprint', 'both', '', '2027-02-01', '2027-02-28')).toBe(false)
    expect(data.plans[0].start).toBe('2027-01-01')
    expect(actions.planDetails('sprint', 'Faster', 'Go', '2027-02-01', '2027-02-28')).toBe(true)
    expect(data.plans[0]).toMatchObject({ name: 'Faster', goal: 'Go', start: '2027-02-01', end: '2027-02-28' })
  })
})
