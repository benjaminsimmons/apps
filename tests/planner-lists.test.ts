import { describe, expect, it } from 'vitest'
import { MAX_NAME, PlannerError, addList, checkName, deleteList, emptyData, moveList, orderLists, renameList, setListArea, setListSort } from '../src/planner/lists.ts'
import type { PlannerData, PlannerList, Task } from '../src/planner/types.ts'

const t0 = new Date('2027-01-01T00:00:00.000Z')
const t1 = new Date('2027-01-02T00:00:00.000Z')
const task = (id: string, listId: string): Task => ({
  id, listId, title: id, done: false, important: false, myDay: null, due: null, remind: null, repeat: 'none', notes: '',
  steps: [], priority: '', focusId: null, createdAt: t0.toISOString(), completedAt: null, updatedAt: t0.toISOString(),
})
const withTasks = (d: PlannerData, tasks: Task[]): PlannerData => ({ ...d, tasks })

describe('planner lists', () => {
  it('empty-data', () => {
    expect(emptyData(t0)).toEqual({
      version: 1,
      lists: [{ id: 'tasks', name: 'Tasks', areaId: null, updatedAt: new Date(0).toISOString() }],
      tasks: [], areas: [], plans: [], settings: { extras: false },
    })
  })
  it('check-name', () => {
    expect(checkName('  Home  ', 'list', [])).toBe('Home')
    expect(() => checkName('  ', 'list', [])).toThrow(new PlannerError('Give the list a name.'))
    expect(() => checkName('x'.repeat(MAX_NAME + 1), 'list', [])).toThrow('List names can be at most 60 characters.')
    expect(checkName('x'.repeat(MAX_NAME), 'list', [])).toHaveLength(60)
    expect(() => checkName('shopping', 'list', ['Shopping'])).toThrow('You already have a list called "Shopping".')
    expect(() => checkName('home', 'area', ['Home'])).toThrow('You already have an area called "Home".')
    expect(() => checkName('', 'Focus plan', [])).toThrow('Give the Focus plan a name.')
    try {
      checkName('', 'list', [])
    } catch (e) {
      expect(e).toBeInstanceOf(PlannerError)
    }
  })
  it('never-mutates', () => {
    const d = emptyData(t0)
    const copy = structuredClone(d)
    addList(d, 'Home', 'h', t1)
    renameList(d, 'tasks', 'Inbox', t1)
    expect(d).toEqual(copy)
  })
  it('unknown-id-no-op', () => {
    const d = emptyData(t0)
    expect(renameList(d, 'nope', 'x', t1)).toBe(d)
    expect(deleteList(d, 'nope', t1)).toBe(d)
    expect(setListArea(d, 'nope', 'a', t1)).toBe(d)
    const gone = { ...addList(d, 'Home', 'h', t1) }
    const deleted = deleteList(gone, 'h', t1)
    expect(renameList(deleted, 'h', 'Again', t1)).toBe(deleted)
  })
  it('touch-changed', () => {
    const d = addList(emptyData(t0), 'Home', 'h', t0)
    const r = renameList(d, 'h', 'House', t1)
    expect(r.lists[1].updatedAt).toBe(t1.toISOString())
    expect(r.lists[0].updatedAt).toBe(new Date(0).toISOString())
  })
  it('add-list', () => {
    const d = addList(emptyData(t0), '  Shopping ', 's', t1)
    expect(d.lists[1]).toEqual({ id: 's', name: 'Shopping', areaId: null, updatedAt: t1.toISOString() })
    expect(() => addList(d, 'SHOPPING', 'x', t1)).toThrow('You already have a list called "Shopping".')
    const del = deleteList(d, 's', t1)
    expect(addList(del, 'Shopping', 's2', t1).lists).toHaveLength(3)
  })
  it('rename-list', () => {
    const d = addList(emptyData(t0), 'Shopping', 's', t0)
    expect(renameList(d, 's', 'SHOPPING', t1).lists[1].name).toBe('SHOPPING')
    expect(() => renameList(d, 's', 'tasks', t1)).toThrow('You already have a list called "Tasks".')
    expect(renameList(d, 's', ' Food ', t1).lists[1]).toEqual({ id: 's', name: 'Food', areaId: null, updatedAt: t1.toISOString() })
  })
  it('delete-list', () => {
    const d = withTasks(addList(emptyData(t0), 'Home', 'h', t0), [task('a', 'h'), task('b', 'tasks')])
    const r = deleteList(d, 'h', t1)
    expect(r.lists[1].deleted).toBe(true)
    expect(r.lists[1].updatedAt).toBe(t1.toISOString())
    expect(r.tasks[0].deleted).toBe(true)
    expect(r.tasks[1].deleted).toBeUndefined()
    expect(() => deleteList(r, 'tasks', t1)).toThrow('Keep at least one list.')
  })
  it('list-area', () => {
    const r = setListArea(emptyData(t0), 'tasks', 'area1', t1)
    expect(r.lists[0].areaId).toBe('area1')
    expect(setListArea(r, 'tasks', null, t1).lists[0].areaId).toBeNull()
  })
  it('order-lists', () => {
    let d = addList(addList(emptyData(t0), 'B', 'b', t0), 'C', 'c', t0)
    d = deleteList(addList(d, 'Gone', 'g', t0), 'g', t0)
    const r = orderLists(d, ['c'], t1)
    const rank = (x: PlannerData) => x.lists.filter((l: PlannerList) => !l.deleted).map((l: PlannerList) => [l.id, l.rank])
    expect(rank(r)).toEqual([['tasks', 2], ['b', 3], ['c', 1]])
    expect(r.lists.every((l: PlannerList) => l.deleted || l.updatedAt === t1.toISOString())).toBe(true)
    expect(r.lists.find((l: PlannerList) => l.id === 'g')).toEqual(d.lists.find((l: PlannerList) => l.id === 'g'))
    const again = orderLists(r, ['c', 'tasks'], new Date('2027-01-03T00:00:00.000Z'))
    expect(again.lists.find((l: PlannerList) => l.id === 'b')?.updatedAt).toBe(t1.toISOString())
    expect(() => orderLists(d, ['g'], t1)).toThrow('That list no longer exists.')
    expect(() => orderLists(d, ['zzz'], t1)).toThrow(PlannerError)
    expect(() => orderLists(d, ['b', 'b'], t1)).toThrow('Name each list once.')
    expect(d.lists.some((l: PlannerList) => 'rank' in l)).toBe(false)
  })
  it('move-list', () => {
    const d = addList(addList(emptyData(t0), 'B', 'b', t0), 'C', 'c', t0)
    const r = moveList(d, 'c', 'up', t1)
    expect(r.lists.map((l: PlannerList) => [l.id, l.rank])).toEqual([['tasks', 1], ['b', 3], ['c', 2]])
    expect(moveList(d, 'tasks', 'up', t1)).toBe(d)
    expect(moveList(d, 'c', 'down', t1)).toBe(d)
    expect(moveList(d, 'zzz', 'down', t1)).toBe(d)
  })
  it('list-sort', () => {
    const d = emptyData(t0)
    const sorted = setListSort(d, 'tasks', 'importance', t1)
    expect([sorted.lists[0].sort, sorted.lists[0].updatedAt]).toEqual(['importance', t1.toISOString()])
    expect(setListSort(sorted, 'tasks', null, t1).lists[0].sort).toBeNull()
    expect(setListSort(d, 'nope', 'due', t1)).toBe(d)
  })
  it('list-sort-reverse: a reversed sort is saved with the sort, and going back to My order drops it', () => {
    const d = emptyData(t0)
    const reversed = setListSort(d, 'tasks', 'custom:cost', t1, true)
    expect([reversed.lists[0].sort, reversed.lists[0].sortReverse]).toEqual(['custom:cost', true])
    expect(setListSort(reversed, 'tasks', 'due', t1).lists[0].sortReverse).toBeUndefined()
    expect(setListSort(reversed, 'tasks', null, t1, true).lists[0].sortReverse).toBeUndefined()
  })
})
