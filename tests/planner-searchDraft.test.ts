import { describe, expect, it } from 'vitest'
import { addCondition, moveCondition, newCondition, removeCondition, setCondition, stepCondition } from '../src/planner/searchDraft.ts'
import type { Condition } from '../src/planner/types.ts'

const c = (id: string): Condition => ({ id, field: 'title', text: id })
const ids = (g: Condition[][]) => g.map((x) => x.map((y) => y.id))

describe('planner search draft', () => {
  it('new: each kind of field starts with what it tests', () => {
    expect(newCondition({ key: 'title', label: 'Title', kind: 'text' }, 'a')).toEqual({ id: 'a', field: 'title', text: '' })
    expect(newCondition({ key: 'due', label: 'Due date', kind: 'date' }, 'a')).toEqual({ id: 'a', field: 'due', from: '', to: '' })
    expect(newCondition({ key: 'custom:n', label: 'Cost', kind: 'number' }, 'a')).toEqual({ id: 'a', field: 'custom:n', from: '', to: '' })
    expect(newCondition({ key: 'list', label: 'List', kind: 'choice' }, 'a')).toEqual({ id: 'a', field: 'list', values: [] })
    expect(newCondition({ key: 'important', label: 'Starred', kind: 'check' }, 'a')).toEqual({ id: 'a', field: 'important', yes: true })
  })
  it('add-set-remove: a group is made by adding to it, and goes when its last condition is removed', () => {
    let g = addCondition([], 0, c('a'))
    g = addCondition(g, 1, c('b'))
    g = addCondition(g, 0, c('x'))
    expect(ids(g)).toEqual([['a', 'x'], ['b']])
    expect(setCondition(g, { group: 0, index: 1 }, c('y'))[0][1].id).toBe('y')
    expect(ids(removeCondition(g, { group: 1, index: 0 }))).toEqual([['a', 'x']])
    expect(g[1][0].id).toBe('b')   // the draft given is not changed
  })
  it('move: a dragged condition takes the place of the one it is dropped on, in its group or another', () => {
    const g = [[c('a'), c('b'), c('c')], [c('d')]]
    expect(ids(moveCondition(g, { group: 0, index: 0 }, { group: 0, index: 2 }))).toEqual([['b', 'c', 'a'], ['d']])
    expect(ids(moveCondition(g, { group: 0, index: 1 }, { group: 1, index: 0 }))).toEqual([['a', 'c'], ['b', 'd']])
    expect(ids(moveCondition(g, { group: 1, index: 0 }, { group: 0, index: 3 }))).toEqual([['a', 'b', 'c', 'd']])
  })
  it('step: the arrows move past a neighbour, and over a group edge into the next group', () => {
    const g = [[c('a'), c('b')], [c('c')]]
    expect(ids(stepCondition(g, { group: 0, index: 1 }, -1))).toEqual([['b', 'a'], ['c']])
    expect(ids(stepCondition(g, { group: 0, index: 1 }, 1))).toEqual([['a'], ['b', 'c']])
    expect(ids(stepCondition(g, { group: 1, index: 0 }, -1))).toEqual([['a', 'b', 'c']])
    expect(ids(stepCondition(g, { group: 0, index: 0 }, -1))).toEqual([['a', 'b'], ['c']])
  })
})
