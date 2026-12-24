import { describe, expect, it } from 'vitest'
import { candidates, chooseSearch, decide, pickCounts, pickRows, searchOf, sizeLine } from '../src/planner/sprintPick.ts'
import { exportJson, parseJson, mergeData } from '../src/planner/transfer.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'

// "Sprint planning mode for iphone": a saved search's tasks, sorted into Not decided, In plan and Not in plan.
const plan = (id: string, name: string) => ({ id, name, goal: '', start: '2026-12-24', end: '2026-12-31', finished: false, updatedAt: T0.toISOString() })
function data(): PlannerData {
  const d = sampleData([sampleTask('a', 'tasks', { estimate: 'M' }), sampleTask('b', 'tasks', { estimate: 'L' }), sampleTask('c', 'tasks', { focusId: 'q' }),
    sampleTask('d', 'shop'), sampleTask('e', 'tasks', { done: true })])
  return {
    ...d, plans: [plan('p', 'Apps 2026-12-24'), plan('q', 'Finances 2026-11-20')],
    searches: [{ id: 's', name: 'Tasks list', done: 'open', groups: [[{ id: 'c1', field: 'list', values: ['tasks'] }]], updatedAt: T0.toISOString() }],
  }
}
const ids = (d: PlannerData, f: 'undecided' | 'in' | 'out') => pickRows(d, 'p', f).map((r) => r.task.id)

describe('planner sprintPick', () => {
  it('no-search: with no saved search chosen, nothing is waiting to be decided', () => {
    expect(candidates(data(), 'p')).toEqual([])
    expect(pickCounts(data(), 'p')).toEqual({ undecided: 0, in: 0, out: 0 })
  })
  it('search: the chosen saved search supplies Not decided, open tasks only, and is kept on the plan', () => {
    const d = chooseSearch(data(), 'p', 's', T1)
    expect(searchOf(d, 'p')).toBe('s')
    expect(ids(d, 'undecided')).toEqual(['a', 'b', 'c'])
  })
  it('moves: In plan and Not in plan each take the task off Not decided, and either can move back', () => {
    let d = chooseSearch(data(), 'p', 's', T0)
    d = decide(d, 'p', 'a', 'in', T1)
    d = decide(d, 'p', 'b', 'out', T1)
    expect([ids(d, 'undecided'), ids(d, 'in'), ids(d, 'out')]).toEqual([['c'], ['a'], ['b']])
    expect(d.tasks.find((t) => t.id === 'a')!.focusId).toBe('p')
    d = decide(d, 'p', 'a', 'out', T1)
    d = decide(d, 'p', 'b', 'undecided', T1)
    expect([ids(d, 'undecided'), ids(d, 'in'), ids(d, 'out')]).toEqual([['b', 'c'], [], ['a']])
    expect(d.tasks.find((t) => t.id === 'a')!.focusId).toBeNull()
    d = decide(d, 'p', 'a', 'in', T1)
    expect([ids(d, 'in'), ids(d, 'out')]).toEqual([['a'], []])
  })
  it('other-plan: a task in another open plan names it, and In plan moves it here', () => {
    let d = chooseSearch(data(), 'p', 's', T0)
    expect(pickRows(d, 'p', 'undecided').find((r) => r.task.id === 'c')!.otherPlan).toBe('Finances 2026-11-20')
    d = decide(d, 'p', 'c', 'in', T1)
    expect(d.tasks.find((t) => t.id === 'c')!.focusId).toBe('p')
  })
  it('sizes: the line counts the plan\'s tasks and each size in it', () => {
    let d = decide(data(), 'p', 'a', 'in', T1)
    d = decide(d, 'p', 'b', 'in', T1)
    expect(sizeLine(d, 'p')).toBe('In plan: 2 tasks · M 1 · L 1')
    expect(sizeLine(data(), 'p')).toBe('In plan: 0 tasks')
  })
  it('change-time: each change stamps the record it changes, so it wins a merge and is saved in the file', () => {
    const d = decide(chooseSearch(data(), 'p', 's', T0), 'p', 'b', 'out', T1)
    const p = d.plans.find((x) => x.id === 'p')!
    expect(p.updatedAt).toBe(T1.toISOString())
    const back = parseJson(exportJson(d))
    expect(pickRows(back, 'p', 'out').map((r) => r.task.id)).toEqual(['b'])
    expect(pickRows(mergeData(data(), d), 'p', 'out').map((r) => r.task.id)).toEqual(['b'])
  })
})

// "Planner: the sprint menu's Plan a sprint link opens the plan you were last on".
describe('planner sprintPick lastPlan', () => {
  it('last-plan: the plan last shown, while still open; otherwise the open plan with the latest start', async () => {
    const { lastPlanId, rememberPlan } = await import('../src/planner/sprintPick.ts')
    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) } }
    const d = { ...data(), plans: [plan('p', 'Apps'), { ...plan('q', 'Later'), start: '2027-01-05' }] }
    expect(lastPlanId(d, storage)).toBe('q')
    rememberPlan('p', storage)
    expect(lastPlanId(d, storage)).toBe('p')
    expect(lastPlanId({ ...d, plans: [d.plans[0]!, { ...d.plans[1]!, finished: true }].reverse() }, storage)).toBe('p')
    rememberPlan('gone', storage)
    expect(lastPlanId(d, storage)).toBe('q')
    expect(lastPlanId({ ...d, plans: [] }, storage)).toBeNull()
  })
})
