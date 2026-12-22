import { describe, expect, it } from 'vitest'
import { PlannerError } from '../src/planner/lists.ts'
import { plannerActions } from '../src/planner/actions.ts'
import { exportJson } from '../src/planner/transfer.ts'
import type { PlannerData, Repeat, Task } from '../src/planner/types.ts'
import type { View } from '../src/planner/actions.ts'
import type { Change } from '../src/planner/usePlanner.ts'
import type { TaskChanges } from '../src/planner/tasks.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const NOW = new Date(2027, 2, 2, 9, 30)
function harness(start: PlannerData) {
  const h = { data: start, calls: 0, message: '', replaced: [] as boolean[] }
  let n = 0
  const run = (change: Change, replaceUnreadable?: boolean): boolean => {
    h.calls += 1
    h.replaced.push(replaceUnreadable === true)
    try {
      h.data = change(h.data, NOW)
      return true
    } catch (e) {
      if (e instanceof PlannerError) {
        h.message = e.message
        return false
      }
      throw e
    }
  }
  return { h, a: plannerActions(run, () => `id${++n}`) }
}

describe('planner actions', () => {
  it('one-run', () => {
    const { h, a } = harness(sampleData())
    expect(a.addTask('list', 'shop', 'Milk')).toBe(true)
    expect(h.calls).toBe(1)
    expect(a.addList('')).toBe(false)
    expect(h.calls).toBe(2)
    expect(h.message).toBe('Give the list a name.')
  })
  it('add-task', () => {
    const { h, a } = harness(sampleData())
    a.addTask('list', 'shop', 'Milk')
    a.addTask('my-day', null, 'Run')
    a.addTask('important', null, 'Tax')
    a.addTask('planned', null, 'Bins')
    a.addTask('list', null, 'Loose')
    expect(h.data.tasks.map((t) => [t.title, t.listId, t.myDay, t.important, t.due])).toEqual([
      ['Milk', 'shop', null, false, null],
      ['Run', 'tasks', null, false, '2027-03-02'],
      ['Tax', 'tasks', null, true, null],
      ['Bins', 'tasks', null, false, '2027-03-02'],
      ['Loose', 'tasks', null, false, null],
    ])
  })
  it('add-task with repeat', () => {
    const { h, a } = harness(sampleData())
    // Called through a typed alias, so this test typechecks before the new argument is built.
    const addTask = a.addTask as (view: View, listId: string | null, title: string, repeat?: Repeat) => boolean
    expect(addTask('list', 'shop', 'Bins', 'weekly')).toBe(true)
    addTask('my-day', null, 'Walk', 'none')
    addTask('list', 'shop', 'Milk')
    expect(h.data.tasks.map((t) => [t.title, t.listId, t.repeat, t.due])).toEqual([
      ['Bins', 'shop', 'weekly', null],
      ['Walk', 'tasks', 'none', '2027-03-02'],
      ['Milk', 'shop', 'none', null],
    ])
    expect(h.calls).toBe(3)
  })
  it('task-actions', () => {
    const { h, a } = harness(sampleData([sampleTask('t', 'tasks', { repeat: 'daily' })]))
    a.important('t')
    expect(h.data.tasks[0].important).toBe(true)
    a.important('t')
    expect(h.data.tasks[0].important).toBe(false)
    a.myDay('t')
    expect(h.data.tasks[0].myDay).toBe('2027-03-02')
    a.myDay('t')
    expect(h.data.tasks[0].myDay).toBeNull()
    expect(a.save('t', { notes: 'hello' })).toBe(true)
    // The page passes the task details' own TaskChanges straight through, so save must take that type.
    const changes: TaskChanges = { notes: 'hello' }
    expect(a.save('t', changes)).toBe(true)
    expect(h.data.tasks[0].notes).toBe('hello')
    a.toggle('t')
    expect(h.data.tasks[0].done).toBe(true)
    expect(h.data.tasks[1].id).toBe('id1')
    a.remove('t')
    expect(h.data.tasks[0].deleted).toBe(true)
    const before = h.data
    expect(a.important('missing')).toBe(true)
    expect(h.data).toBe(before)
  })
  it('step-actions', () => {
    const { h, a } = harness(sampleData([sampleTask('t', 'tasks')]))
    a.addSteps('t', ['Pack', 'Go'])
    expect(h.calls).toBe(1)
    expect(h.data.tasks[0].steps.map((s) => s.title)).toEqual(['Pack', 'Go'])
    a.addStep('t', 'Return')
    a.toggleStep('t', 'id1')
    expect(h.data.tasks[0].steps[0].done).toBe(true)
    a.deleteStep('t', 'id2')
    expect(h.data.tasks[0].steps.map((s) => s.title)).toEqual(['Pack', 'Return'])
  })
  it('list-actions', () => {
    const { h, a } = harness(sampleData())
    a.addList('Home')
    expect(h.data.lists[2]).toMatchObject({ id: 'id1', name: 'Home' })
    a.renameList('id1', 'House')
    a.listArea('id1', 'area')
    expect(h.data.lists[2]).toMatchObject({ name: 'House', areaId: 'area' })
    a.deleteList('id1')
    expect(h.data.lists[2].deleted).toBe(true)
  })
  it('move-buttons and area-archived actions', () => {
    const { h, a } = harness(sampleData())
    a.moveButtons(true)
    expect(h.data.settings.moveButtons).toBe(true)
    a.addArea('Old')
    a.areaArchived('id1', true)
    expect(h.data.areas[0]).toMatchObject({ name: 'Old', archived: true })
  })
  it('layout-actions', () => {
    const { h, a } = harness(sampleData())
    expect(a.addLayout('Checklist')).toBe(true)
    expect(h.data.settings.layouts?.[0]).toMatchObject({ id: 'id1', name: 'Checklist' })
    a.editLayout('id1', { fields: ['steps', 'notes'] })
    expect(h.data.settings.layouts?.[0].fields).toEqual(['steps', 'notes'])
    a.setListLayout('shop', 'id1')
    expect(h.data.lists[1].layoutId).toBe('id1')
    a.deleteLayout('id1')
    expect(h.data.settings.layouts).toEqual([])
    expect(h.data.lists[1].layoutId).toBeNull()
    expect(a.addLayout(' ')).toBe(false)
    expect(h.message).toBe('Give the layout a name.')
    expect(h.calls).toBe(5)
  })
  it('bulk-actions', () => {
    const { h, a } = harness(sampleData([sampleTask('m', 'shop', { title: 'Milk' })]))
    const kept: { before: PlannerData; after: PlannerData }[] = []
    expect(a.bulk([{ kind: 'deleteTask', task: 'm' }, { kind: 'addList', name: 'Garden' }], (u: { before: PlannerData; after: PlannerData }) => kept.push(u))).toBe(true)
    expect(h.calls).toBe(1)
    expect(h.data.tasks[0].deleted).toBe(true)
    expect(h.data.lists[2]).toMatchObject({ id: 'id1', name: 'Garden' })
    expect(kept).toHaveLength(1)
    expect(kept[0].before.tasks[0].deleted).toBeUndefined()
    expect(kept[0].after).toBe(h.data)
    expect(a.bulk([{ kind: 'addList', name: 'garden' }], (u: { before: PlannerData; after: PlannerData }) => kept.push(u))).toBe(false)
    expect(h.message).toBe('You already have a list called "Garden".')
    expect(kept).toHaveLength(1)
    expect(a.undoBulk(kept[0])).toBe(true)
    expect(h.data.tasks[0].deleted).toBeUndefined()
    expect(h.data.lists[2].deleted).toBe(true)
  })
  it('extras-actions', () => {
    const { h, a } = harness(sampleData())
    a.extras(true)
    expect(h.data.settings.extras).toBe(true)
    a.addArea('Home')
    expect(h.data.areas[0]).toMatchObject({ id: 'id1', name: 'Home' })
    a.addArea('Work')
    expect(a.renameArea('id1', 'House')).toBe(true)
    expect(h.data.areas[0].name).toBe('House')
    expect(a.orderAreas(['id2', 'id1'])).toBe(true)
    expect(h.data.areas.map((x) => x.rank)).toEqual([2, 1])
    a.deleteArea('id1')
    expect(h.data.areas[0].deleted).toBe(true)
    a.addPlan('Week', 'Tidy up', '2027-03-01', '2027-03-07')
    expect(h.data.plans[0]).toMatchObject({ id: 'id3', name: 'Week', goal: 'Tidy up' })
    expect(a.planDates('id3', '2027-03-02', '2027-03-09')).toBe(true)
    expect(h.data.plans[0]).toMatchObject({ start: '2027-03-02', end: '2027-03-09' })
    a.finishPlan('id3')
    expect(h.data.plans[0].finished).toBe(true)
  })
  it('import-actions', () => {
    const { h, a } = harness(sampleData())
    a.importRows([{ title: 'Pay bill', list: 'Home', due: null, notes: '', important: false, done: false, steps: [] }])
    expect(h.data.lists[2].name).toBe('Home')
    expect(h.data.tasks[0].title).toBe('Pay bill')
    expect(h.replaced.every((r) => !r)).toBe(true)
    const other = sampleData([sampleTask('x', 'tasks')])
    h.replaced = []
    expect(a.restore(exportJson(other))).toBe(true)
    expect(h.replaced).toEqual([true])
    expect(h.data.tasks.map((t) => t.id)).toContain('x')
    a.remove('x')
    expect(h.data.tasks.find((t) => t.id === 'x')?.deleted).toBe(true)
    expect(a.restore(exportJson(other))).toBe(true)
    expect(h.data.tasks.find((t) => t.id === 'x')?.deleted).toBeUndefined()
    expect(a.restore('nonsense')).toBe(false)
    expect(h.message).toBe('This file is not a Planner backup.')
  })
  it('move', () => {
    const { h, a } = harness(sampleData([sampleTask('a', 'tasks'), sampleTask('b', 'tasks')]))
    const move = (a as unknown as { move(id: string, d: 'up' | 'down'): boolean }).move
    expect(move('b', 'up')).toBe(true)
    expect(h.data.tasks.map((t) => t.rank)).toEqual([2, 1])
  })
  it('order', () => {
    const { h, a } = harness(sampleData([sampleTask('a', 'tasks'), sampleTask('b', 'tasks'), sampleTask('c', 'tasks')]))
    expect(a.order('tasks', ['c', 'a', 'b'])).toBe(true)
    expect(h.data.tasks.map((t: Task) => t.rank)).toEqual([2, 3, 1])
  })
  it('orderLists', () => {
    const { h, a } = harness(sampleData())
    expect(a.orderLists(['shop', 'tasks'])).toBe(true)
    expect(h.data.lists.map((l) => [l.id, l.rank])).toEqual([['tasks', 2], ['shop', 1]])
  })
  it('step order', () => {
    const { h, a } = harness(sampleData([sampleTask('a', 'tasks', { steps: [{ id: 's1', title: 'Pack', done: false }, { id: 's2', title: 'Go', done: false }] })]))
    expect(a.moveStep('a', 's2', 'up')).toBe(true)
    expect(h.data.tasks[0].steps.map((s) => s.id)).toEqual(['s2', 's1'])
    expect(a.orderSteps('a', ['s1', 's2'])).toBe(true)
    expect(h.data.tasks[0].steps.map((s) => s.id)).toEqual(['s1', 's2'])
  })
  it('orderImportant', () => {
    const { h, a } = harness(sampleData([sampleTask('a', 'tasks', { important: true }), sampleTask('b', 'tasks', { important: true })]))
    expect(a.orderImportant(['b', 'a'])).toBe(true)
    expect(h.data.tasks.map((t: Task) => t.importantRank)).toEqual([2, 1])
  })
  it('duplicate-list: gives the id of the copy, or null when the list is gone', () => {
    const { h, a } = harness(sampleData([sampleTask('a', 'shop', { title: 'Milk' })]))
    const id = a.duplicateList('shop')
    expect(id).not.toBeNull()
    expect(h.data.lists.find((l) => l.id === id)?.name).toBe('Shopping copy')
    expect(h.data.tasks.filter((t) => t.listId === id).map((t) => t.title)).toEqual(['Milk'])
    expect(a.duplicateList('nope')).toBeNull()
  })
  it('list-colour', () => {
    const { h, a } = harness(sampleData())
    expect(a.listColour('shop', 'pink')).toBe(true)
    expect(h.data.lists[1].colour).toBe('pink')
  })
  it('waiting', () => {
    const { h, a } = harness(sampleData([sampleTask('a', 'shop', { title: 'Plan the shed', waiting: 'plan' }), sampleTask('b', 'shop', { waiting: 'build' })]))
    expect(a.approve('a')).toBe(true)
    expect(h.data.tasks[0].waiting).toBeUndefined()
    expect(a.askForChanges('b', 'Add a window')).toBe(true)
    expect([h.data.tasks[1].waiting, h.data.tasks[1].notes.endsWith(': Changes asked for: Add a window')]).toEqual([undefined, true])
  })
  it('list-show', () => {
    const { h, a } = harness(sampleData())
    expect(a.listShow('shop', 'grid')).toBe(true)
    expect(h.data.lists[1].show).toBe('grid')
  })
  it('list-sort', () => {
    const { h, a } = harness(sampleData())
    expect(a.listSort('shop', 'title')).toBe(true)
    expect(h.data.lists[1].sort).toBe('title')
    expect(a.listSort('shop', 'priority', true)).toBe(true)
    expect([h.data.lists[1].sort, h.data.lists[1].sortReverse]).toEqual(['priority', true])
  })
  it('many-tasks', () => {
    const { h, a } = harness(sampleData([
      sampleTask('a', 'tasks', { repeat: 'daily', due: '2027-03-02' }), sampleTask('b', 'tasks', { done: true }), sampleTask('c', 'tasks'), sampleTask('d', 'tasks'),
    ]))
    expect(a.completeTasks(['a', 'b', 'c'])).toBe(true)
    expect(h.calls).toBe(1)
    expect(h.data.tasks.map((t) => [t.id, t.done, t.due])).toEqual([
      ['a', true, '2027-03-02'], ['b', true, null], ['c', true, null], ['d', false, null], ['id1', false, '2027-03-03'],
    ])
    expect(a.moveTasks(['id1', 'd'], 'shop')).toBe(true)
    expect(h.data.tasks.filter((t) => t.listId === 'shop').map((t) => t.id)).toEqual(['d', 'id1'])
    expect(a.deleteTasks(['d', 'id1'])).toBe(true)
    expect(h.data.tasks.filter((t) => t.deleted).map((t) => t.id)).toEqual(['d', 'id1'])
    expect(h.calls).toBe(3)
  })
  it('edit-tasks: one change to several tasks is one save, and a deleted task is left alone', () => {
    const { h, a } = harness(sampleData([sampleTask('a', 'tasks'), sampleTask('b', 'shop'), sampleTask('c', 'tasks')]))
    expect(a.editTasks(['a', 'b', 'gone'], { priority: 'high', due: '2027-03-05' })).toBe(true)
    expect(h.calls).toBe(1)
    expect(h.data.tasks.map((t) => [t.id, t.priority, t.due])).toEqual([['a', 'high', '2027-03-05'], ['b', 'high', '2027-03-05'], ['c', '', null]])
  })
})

describe('planner actions, with a record dated later than now', () => {
  it('edit-wins: an edit to a task dated ahead of the clock is dated just after it, so it wins a merge', () => {
    const ahead = new Date(NOW.getTime() + 86400000).toISOString()
    const start = sampleData([sampleTask('m', 'shop')])
    const target = start.tasks[0]
    const { h, a } = harness({ ...start, tasks: start.tasks.map((t) => (t.id === target.id ? { ...t, updatedAt: ahead } : t)) })
    expect(a.important(target.id)).toBe(true)
    expect(h.data.tasks.find((t) => t.id === target.id)?.updatedAt).toBe(new Date(Date.parse(ahead) + 1).toISOString())
  })
})
