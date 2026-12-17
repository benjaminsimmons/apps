import { describe, expect, it } from 'vitest'
import {
  BULK_UNREADABLE, MAX_BULK, applyBulk, bulkPrompt, describeBulk, parseBulk, startsTicked, undoBulk, type BulkAction,
} from '../src/planner/bulk.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask, T1 } from './planner-fixtures.ts'

const T2 = new Date('2027-03-03T10:00:00.000Z')
const data = (): PlannerData => {
  const d = sampleData([
    sampleTask('m', 'shop', { title: 'Milk', notes: 'Full cream', steps: [{ id: 's1', title: 'Check fridge', done: true }] }),
    sampleTask('b', 'shop', { title: 'Bread' }),
    sampleTask('r', 'tasks', { title: 'Shopping run', notes: 'Saturday' }),
    sampleTask('o', 'old', { title: 'Old thing', done: true, completedAt: '2027-01-05T08:00:00.000Z' }),
    sampleTask('x', 'shop', { title: 'Gone', deleted: true }),
    sampleTask('h', 'hidden', { title: 'In a deleted list' }),
  ])
  d.lists.push(
    { id: 'old', name: 'Old', areaId: null, updatedAt: T1.toISOString() },
    { id: 'hidden', name: 'Hidden', areaId: null, updatedAt: T1.toISOString(), deleted: true },
  )
  return d
}
const ids = (d: PlannerData) => ({ lists: d.lists.map((l) => l.id), tasks: d.tasks.map((t) => t.id) })

describe('planner bulk', () => {
  it('prompt', () => {
    const p = bulkPrompt('  merge the old list into shopping ', data(), '2027-03-02').split('\n')
    expect(p[0]).toBe('You help a person change their to-do lists in the app Planner. Today is 2027-03-02.')
    expect(p[1]).toBe('Their request: merge the old list into shopping')
    expect(p[2]).toBe('Their lists, as JSON: [{"id":"tasks","name":"Tasks"},{"id":"shop","name":"Shopping"},{"id":"old","name":"Old"}]')
    expect(JSON.parse(p[3].replace('Their tasks, as JSON: ', ''))).toEqual([
      { id: 'm', list: 'shop', title: 'Milk', done: false, due: null, starred: false, completed: null },
      { id: 'b', list: 'shop', title: 'Bread', done: false, due: null, starred: false, completed: null },
      { id: 'r', list: 'tasks', title: 'Shopping run', done: false, due: null, starred: false, completed: null },
      { id: 'o', list: 'old', title: 'Old thing', done: true, due: null, starred: false, completed: '2027-01-05' },
    ])
    expect(p[3]).not.toContain('Full cream')
    expect(p[4]).toBe('Answer with only a JSON array of changes, and nothing else. Each change is one of these, using the ids above:')
    expect(p.slice(5, 15).map((l) => JSON.parse(l.replace(/<[^>]*>/g, 'x').replace(':x}', ':true}')).kind)).toEqual([
      'addTask', 'editTask', 'moveTask', 'deleteTask', 'addList', 'renameList', 'deleteList', 'mergeLists', 'mergeTasks', 'orderLists',
    ])
    expect(p[15]).toBe('Make only the changes the request asks for. If nothing should change, answer [].')
    expect(p).toHaveLength(16)
  })
  it('parse-json', () => {
    expect(parseBulk('Here you go:\n```json\n[{"kind":"deleteTask","task":"b"}]\n```', data())).toEqual([{ kind: 'deleteTask', task: 'b' }])
    expect(parseBulk('[]', data())).toEqual([])
    for (const bad of ['Sorry, I cannot help.', '[not json]', '{"kind":"deleteTask"}']) {
      expect(() => parseBulk(bad, data()), bad).toThrow(BULK_UNREADABLE)
    }
  })
  it('parse-keep', () => {
    const answer: unknown[] = [
      { kind: 'addTask', list: 'shop', title: ' Eggs ', due: '2027-03-04', extra: 1 },
      { kind: 'addTask', list: 'shop', title: 'Jam', due: '2027-02-31' },
      { kind: 'addTask', list: 'hidden', title: 'No' },
      { kind: 'addTask', list: 'shop', title: '  ' },
      { kind: 'editTask', task: 'm', due: null, important: true },
      { kind: 'editTask', task: 'm' },
      { kind: 'editTask', task: 'x', title: 'Deleted task' },
      { kind: 'editTask', task: 'h', title: 'Task in a deleted list' },
      { kind: 'moveTask', task: 'm', list: 'tasks' },
      { kind: 'moveTask', task: 'm', list: 'shop' },
      { kind: 'deleteTask', task: 'nope' },
      { kind: 'addList', name: 'Garden' },
      { kind: 'renameList', list: 'old', name: 'Archive' },
      { kind: 'deleteList', list: 'old' },
      { kind: 'mergeLists', from: 'old', into: 'old' },
      { kind: 'mergeLists', from: 'old', into: 'shop' },
      { kind: 'mergeTasks', tasks: ['m', 'b', 'm'], into: 'r' },
      { kind: 'mergeTasks', tasks: ['r'], into: 'r' },
      { kind: 'mergeTasks', tasks: ['m', 'b'], into: 'r' },
      { kind: 'orderLists', lists: ['shop', 'tasks'] },
      { kind: 'orderLists', lists: ['old', 'shop', 'tasks'] },
      { kind: 'launchRocket' }, 'text', null,
    ]
    expect(parseBulk(JSON.stringify(answer), data())).toEqual([
      { kind: 'addTask', list: 'shop', title: 'Eggs', due: '2027-03-04' },
      { kind: 'addTask', list: 'shop', title: 'Jam' },
      { kind: 'editTask', task: 'm', due: null, important: true },
      { kind: 'moveTask', task: 'm', list: 'tasks' },
      { kind: 'addList', name: 'Garden' },
      { kind: 'renameList', list: 'old', name: 'Archive' },
      { kind: 'deleteList', list: 'old' },
      { kind: 'mergeLists', from: 'old', into: 'shop' },
      { kind: 'mergeTasks', tasks: ['m', 'b'], into: 'r' },
      { kind: 'orderLists', lists: ['old', 'shop', 'tasks'] },
    ])
    const many = Array.from({ length: MAX_BULK + 5 }, (_, i) => ({ kind: 'addList', name: 'List ' + i }))
    expect(parseBulk(JSON.stringify(many), data())).toHaveLength(MAX_BULK)
  })
  it('describe', () => {
    const d = data()
    const say = (a: BulkAction) => describeBulk(a, d)
    expect(say({ kind: 'addTask', list: 'shop', title: 'Eggs' })).toBe('Add "Eggs" to "Shopping"')
    expect(say({ kind: 'addTask', list: 'shop', title: 'Eggs', due: '2027-03-04' })).toBe('Add "Eggs" to "Shopping", due 2027-03-04')
    expect(say({ kind: 'editTask', task: 'm', title: 'Full cream milk', due: '2027-03-04', important: true }))
      .toBe('Change "Milk": rename it "Full cream milk", due 2027-03-04, star it')
    expect(say({ kind: 'editTask', task: 'm', due: null, important: false })).toBe('Change "Milk": no due date, unstar it')
    expect(say({ kind: 'moveTask', task: 'm', list: 'tasks' })).toBe('Move "Milk" to "Tasks"')
    expect(say({ kind: 'deleteTask', task: 'm' })).toBe('Delete the task "Milk"')
    expect(say({ kind: 'addList', name: 'Garden' })).toBe('Add the list "Garden"')
    expect(say({ kind: 'renameList', list: 'old', name: 'Archive' })).toBe('Rename the list "Old" to "Archive"')
    expect(say({ kind: 'deleteList', list: 'shop' })).toBe('Delete the list "Shopping" and its 2 tasks')
    expect(say({ kind: 'deleteList', list: 'old' })).toBe('Delete the list "Old" and its 1 task')
    d.lists.push({ id: 'empty', name: 'Empty', areaId: null, updatedAt: T1.toISOString() })
    expect(say({ kind: 'deleteList', list: 'empty' })).toBe('Delete the empty list "Empty"')
    expect(say({ kind: 'mergeLists', from: 'empty', into: 'old' })).toBe('Merge the empty list "Empty" into "Old"')
    expect(say({ kind: 'mergeLists', from: 'old', into: 'shop' })).toBe('Merge the list "Old" into "Shopping", moving its 1 task')
    expect(say({ kind: 'mergeLists', from: 'shop', into: 'old' })).toBe('Merge the list "Shopping" into "Old", moving its 2 tasks')
    expect(say({ kind: 'mergeTasks', tasks: ['m'], into: 'r' })).toBe('Merge "Milk" into "Shopping run"')
    expect(say({ kind: 'mergeTasks', tasks: ['m', 'b', 'o'], into: 'r' })).toBe('Merge "Milk", "Bread" and "Old thing" into "Shopping run"')
    expect(say({ kind: 'orderLists', lists: ['shop', 'tasks', 'old'] })).toBe('Put the lists in this order: "Shopping", "Tasks", "Old"')
  })
  it('ticked', () => {
    expect(startsTicked({ kind: 'deleteTask', task: 'm' })).toBe(false)
    expect(startsTicked({ kind: 'deleteList', list: 'old' })).toBe(false)
    expect(startsTicked({ kind: 'mergeLists', from: 'old', into: 'shop' })).toBe(true)
    expect(startsTicked({ kind: 'addList', name: 'Garden' })).toBe(true)
  })
  it('apply', () => {
    const d = data()
    let n = 0
    const e = applyBulk(d, [
      { kind: 'addTask', list: 'shop', title: 'Eggs', due: '2027-03-04' },
      { kind: 'editTask', task: 'b', title: 'Sourdough', important: true },
      { kind: 'moveTask', task: 'b', list: 'tasks' },
      { kind: 'addList', name: 'Garden' },
      { kind: 'renameList', list: 'old', name: 'Archive' },
      { kind: 'orderLists', lists: ['old', 'shop', 'tasks', 'n2'] },
    ], () => 'n' + ++n, T2)
    expect(e.tasks.find((t) => t.id === 'n1')).toMatchObject({ listId: 'shop', title: 'Eggs', due: '2027-03-04' })
    expect(e.tasks.find((t) => t.id === 'b')).toMatchObject({ title: 'Sourdough', important: true, listId: 'tasks', notes: '' })
    expect(e.lists.find((l) => l.id === 'n2')?.name).toBe('Garden')
    expect(e.lists.find((l) => l.id === 'old')?.name).toBe('Archive')
    expect(e.lists.find((l) => l.id === 'old')?.rank).toBe(1)
    expect(ids(d)).toEqual(ids(data()))
    expect(d.tasks.find((t) => t.id === 'b')?.title).toBe('Bread')
  })
  it('apply-merge', () => {
    let n = 0
    const e = applyBulk(data(), [
      { kind: 'mergeTasks', tasks: ['m', 'b'], into: 'r' },
      { kind: 'mergeLists', from: 'old', into: 'tasks' },
    ], () => 'n' + ++n, T2)
    const run = e.tasks.find((t) => t.id === 'r')
    expect(run?.steps.map((s) => s.title)).toEqual(['Milk', 'Check fridge', 'Bread'])
    expect(run?.notes).toBe('Saturday\n\nMilk: Full cream')
    expect(e.tasks.filter((t) => t.id === 'm' || t.id === 'b').map((t) => t.deleted)).toEqual([true, true])
    expect(e.tasks.find((t) => t.id === 'o')?.listId).toBe('tasks')
    expect(e.lists.find((l) => l.id === 'old')?.deleted).toBe(true)
  })
  it('apply-throws', () => {
    const d = data()
    expect(() => applyBulk(d, [{ kind: 'deleteTask', task: 'm' }, { kind: 'addList', name: 'shopping' }], () => 'n1', T2))
      .toThrow('You already have a list called "Shopping".')
    expect(d.tasks.find((t) => t.id === 'm')?.deleted).toBeUndefined()
  })
  it('undo', () => {
    const before = data()
    const after = applyBulk(before, [
      { kind: 'addTask', list: 'shop', title: 'Eggs' },
      { kind: 'deleteTask', task: 'm' },
      { kind: 'renameList', list: 'old', name: 'Archive' },
    ], () => 'n1', T1)
    const current = structuredClone(after)
    current.tasks.find((t) => t.id === 'b')!.title = 'Bread changed since'
    const back = undoBulk({ before, after }, current, T2)
    const stamp = T2.toISOString()
    expect(back.tasks.find((t) => t.id === 'm')).toEqual({ ...before.tasks.find((t) => t.id === 'm'), updatedAt: stamp })
    expect(back.tasks.find((t) => t.id === 'n1')).toMatchObject({ title: 'Eggs', deleted: true, updatedAt: stamp })
    expect(back.lists.find((l) => l.id === 'old')).toMatchObject({ name: 'Old', updatedAt: stamp })
    expect(back.tasks.find((t) => t.id === 'b')?.title).toBe('Bread changed since')
    expect(back.lists.find((l) => l.id === 'shop')).toBe(current.lists.find((l) => l.id === 'shop'))
    const gone = { ...current, tasks: current.tasks.filter((t) => t.id !== 'm') }
    expect(undoBulk({ before, after }, gone, T2).tasks.at(-1)).toMatchObject({ id: 'm', title: 'Milk', updatedAt: stamp })
    expect(current.tasks.find((t) => t.id === 'n1')?.deleted).toBeUndefined()
  })
})
