import { describe, expect, it } from 'vitest'
import { keptParams, readStart, startGroups, startParams } from '../src/planner/searchStart.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { sampleData, T0 } from './planner-fixtures.ts'

// "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"
const data = (): PlannerData => {
  const d = sampleData()
  d.lists = [...d.lists, { id: 'old', name: 'Old', areaId: null, deleted: true, updatedAt: T0.toISOString() }]
  return d
}

describe('searchStart', () => {
  it('read-start: the words trimmed, and the live lists named, each once, in the order given', () => {
    expect(readStart({ q: '  milk  ', lists: 'shop, old,nowhere,shop,tasks' }, data())).toEqual({ words: 'milk', listIds: ['shop', 'tasks'] })
    expect(readStart({}, data())).toEqual({ words: '', listIds: [] })
    expect(readStart({ q: '   ', lists: '' }, data())).toEqual({ words: '', listIds: [] })
    expect(readStart({ lists: 'tasks,shop' }, data())).toEqual({ words: '', listIds: ['tasks', 'shop'] })
  })
  it('start-params: q only for words, lists only for at least one list, in that order', () => {
    expect(startParams({ words: ' milk ', listIds: ['shop', 'tasks'] })).toEqual({ q: 'milk', lists: 'shop,tasks' })
    expect(Object.keys(startParams({ words: 'milk', listIds: ['shop'] }))).toEqual(['q', 'lists'])
    expect(startParams({ words: '  ', listIds: ['shop'] })).toEqual({ lists: 'shop' })
    expect(startParams({ words: 'milk', listIds: [] })).toEqual({ q: 'milk' })
    expect(startParams({ words: '', listIds: [] })).toEqual({})
  })
  it('start-groups: one group, the words first and then the lists; nothing when there is neither', () => {
    let n = 0
    const newId = () => { n += 1; return 'c' + String(n) }
    expect(startGroups({ words: 'milk', listIds: ['shop'] }, newId)).toEqual([[{ id: 'c1', field: 'words', text: 'milk' }, { id: 'c2', field: 'list', values: ['shop'] }]])
    expect(startGroups({ words: '', listIds: ['shop', 'tasks'] }, newId)).toEqual([[{ id: 'c3', field: 'list', values: ['shop', 'tasks'] }]])
    expect(startGroups({ words: ' milk ', listIds: [] }, newId)).toEqual([[{ id: 'c4', field: 'words', text: 'milk' }]])
    expect(startGroups({ words: ' ', listIds: [] }, newId)).toEqual([])
    const lists = ['shop']
    const groups = startGroups({ words: '', listIds: lists }, newId)
    expect(groups[0][0].values).not.toBe(lists)
  })
  it('kept-params: Search keeps its words, Advanced search its words and lists, other pages nothing', () => {
    expect(keptParams('search', { q: 'milk', task: 'a' })).toEqual({ q: 'milk' })
    expect(keptParams('search', { q: '' })).toEqual({ q: '' })
    expect(keptParams('search', { task: 'a' })).toEqual({})
    expect(keptParams('advanced-search', { q: 'milk', lists: 'shop', task: 'a', other: 'x' })).toEqual({ q: 'milk', lists: 'shop' })
    expect(Object.keys(keptParams('advanced-search', { lists: 'shop', q: 'milk' }))).toEqual(['q', 'lists'])
    expect(keptParams('advanced-search', { task: 'a' })).toEqual({})
    expect(keptParams('list', { q: 'milk', select: '1', task: 'a' })).toEqual({})
  })
})
