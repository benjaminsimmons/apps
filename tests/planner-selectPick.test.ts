import { describe, expect, it } from 'vitest'
import { pickAll, pickedCounts, pickedRows, pickNone, pickOne, selectedIds, SELECT_FILTERS, SELECT_MOVES, type Picks } from '../src/planner/selectPick.ts'
import { sampleTask } from './planner-fixtures.ts'

// "Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks".
const tasks = [sampleTask('a', 'shop', { title: 'Milk' }), sampleTask('b', 'shop', { title: 'Bread' }), sampleTask('c', 'shop', { title: 'Tea' })]
const ids = (list: { id: string }[]) => list.map((t) => t.id)

describe('planner selectPick', () => {
  it('names: the filters are Not decided, Selected and Not selected, and the moves Back to not decided, Select and Leave out', () => {
    expect(SELECT_FILTERS).toEqual([{ filter: 'undecided', label: 'Not decided' }, { filter: 'in', label: 'Selected' }, { filter: 'out', label: 'Not selected' }])
    expect(SELECT_MOVES).toEqual({ undecided: 'Back to not decided', in: 'Select', out: 'Leave out' })
  })
  it('rows: each filter holds its tasks in the order given; a task with no pick is not decided, and picks for tasks not given are ignored', () => {
    const picks: Picks = { c: 'in', a: 'out', gone: 'in' }
    expect(ids(pickedRows(tasks, picks, 'undecided'))).toEqual(['b'])
    expect(ids(pickedRows(tasks, picks, 'in'))).toEqual(['c'])
    expect(ids(pickedRows(tasks, picks, 'out'))).toEqual(['a'])
    expect(pickedCounts(tasks, picks)).toEqual({ undecided: 1, in: 1, out: 1 })
    expect(pickedCounts(tasks, {})).toEqual({ undecided: 3, in: 0, out: 0 })
  })
  it('pick-one: moves one task and leaves the picks given unchanged; Not decided takes its pick away', () => {
    const start: Picks = { a: 'in' }
    const next = pickOne(start, 'b', 'out')
    expect(next).toEqual({ a: 'in', b: 'out' })
    expect(start).toEqual({ a: 'in' })
    expect(pickOne(next, 'a', 'undecided')).toEqual({ b: 'out' })
    expect(pickOne(next, 'b', 'in')).toEqual({ a: 'in', b: 'in' })
  })
  it('pick-all: every task not decided is selected; Not selected ones stay', () => {
    expect(pickAll(tasks, { b: 'out' })).toEqual({ a: 'in', b: 'out', c: 'in' })
  })
  it('pick-none: every selected task goes back to Not decided; Not selected ones stay', () => {
    expect(pickNone({ a: 'in', b: 'out', c: 'in' })).toEqual({ b: 'out' })
  })
  it('selected: the ids of the selected tasks, in the order given', () => {
    expect(selectedIds(tasks, { c: 'in', a: 'in', b: 'out', gone: 'in' })).toEqual(['a', 'c'])
  })
})
