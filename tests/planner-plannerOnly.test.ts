import { describe, expect, it } from 'vitest'
import { plannerActions } from '../src/planner/actions.ts'
import { setCoding, setDevAreas } from '../src/planner/codingSetting.ts'
import { builderListIds, openInBuilder, plannerOnly } from '../src/planner/plannerOnly.ts'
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
  it('leaves out the ticked areas, their lists and tasks, and a plan of only their tasks', () => {
    const shown = plannerOnly(chosen())
    expect([ids(shown.areas), ids(shown.lists), ids(shown.tasks), ids(shown.plans)]).toEqual([['home'], ['shop'], ['tax'], ['both', 'empty']])
  })
  it('leaves out a finished sprint whose tasks are done', () => {
    const data = chosen()
    data.plans[0] = { ...data.plans[0], finished: true }
    data.tasks[0] = { ...data.tasks[0], done: true }
    expect(ids(plannerOnly(data).plans)).toEqual(['both', 'empty'])
  })
  it('counts the tasks of a mixed plan that only App Builder shows', () => {
    const data = chosen()
    expect([openInBuilder(data, 'both'), openInBuilder(data, 'empty')]).toEqual([1, 0])
    data.tasks[1] = { ...data.tasks[1], done: true }
    expect(openInBuilder(data, 'both')).toBe(0)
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
})
