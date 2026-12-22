import { describe, expect, it } from 'vitest'
import { applyBulk, undoBulk } from '../src/planner/bulkApply.ts'
import { T1, sampleData, sampleTask } from './planner-fixtures.ts'

const T2 = new Date('2027-03-03T10:00:00.000Z')
const start = () => sampleData([sampleTask('m', 'shop', { title: 'Milk' }), sampleTask('b', 'shop', { title: 'Bread' })])

describe('planner bulkApply', () => {
  it('apply: the changes are made in order, and the data given is left alone', () => {
    const before = start()
    let n = 0
    const after = applyBulk(before, [{ kind: 'mergeTasks', tasks: ['b'], into: 'm' }, { kind: 'addList', name: 'Garden' }], () => `n${++n}`, T1)
    expect(after.tasks.find((t) => t.id === 'm')?.steps.map((s) => s.title)).toEqual(['Bread'])
    expect(after.tasks.find((t) => t.id === 'b')?.deleted).toBe(true)
    expect(after.lists.at(-1)?.name).toBe('Garden')
    expect(before).toEqual(start())
  })
  it('propose: a proposal is added, marked as Gemini\'s, and the setting itself is not changed', () => {
    // "Allow Gemini to alter settings"
    const before = start()
    const after = applyBulk(before, [{ kind: 'propose', change: { kind: 'setting', setting: 'extras', value: true }, why: 'Asked.' }], () => 'p1', T1)
    expect(after.settings).toEqual(before.settings)
    expect(after.proposals).toEqual([{ id: 'p1', updatedAt: T1.toISOString(), why: 'Asked.', by: 'gemini', change: { kind: 'setting', setting: 'extras', value: true } }])
    const back = undoBulk({ before, after }, after, T2)
    expect(back.proposals?.map((p) => [p.id, p.deleted])).toEqual([['p1', true]])
    expect(undoBulk({ before, after: before }, before, T2).proposals).toBeUndefined()
  })
  it('undo: what the change touched goes back, and later work is kept', () => {
    const before = start()
    const after = applyBulk(before, [{ kind: 'deleteTask', task: 'm' }, { kind: 'addList', name: 'Garden' }], () => 'g', T1)
    const current = { ...after, tasks: after.tasks.map((t) => (t.id === 'b' ? { ...t, title: 'Rolls' } : t)) }
    const back = undoBulk({ before, after }, current, T2)
    expect(back.tasks.find((t) => t.id === 'm')).toEqual({ ...before.tasks[0], updatedAt: T2.toISOString() })
    expect(back.tasks.find((t) => t.id === 'b')?.title).toBe('Rolls')
    expect(back.lists.find((l) => l.id === 'g')?.deleted).toBe(true)
  })
})
