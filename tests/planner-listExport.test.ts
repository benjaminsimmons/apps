import { describe, expect, it } from 'vitest'
import { listExport, listFileName } from '../src/planner/listExport.ts'
import { exportJson, parseJson, restoreData } from '../src/planner/transfer.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'

// "Export a list to json to email its details"
const start = () => {
  const d = sampleData([
    sampleTask('a', 'shop', { title: 'Milk', notes: 'Oat', steps: [{ id: 's', title: 'Check fridge', done: false }], custom: { n: 2 }, focusId: 'p1' }),
    sampleTask('b', 'shop', { title: 'Bread', done: true }),
    sampleTask('c', 'shop', { title: 'Gone', deleted: true }),
    sampleTask('d', 'tasks', { title: 'Elsewhere' }),
  ])
  d.areas = [{ id: 'home', name: 'Home', updatedAt: T0.toISOString() }, { id: 'work', name: 'Work', updatedAt: T0.toISOString() }]
  d.lists = d.lists.map((l) => (l.id === 'shop' ? { ...l, areaId: 'home' } : l))
  d.plans = [{ id: 'p1', name: 'March', start: '2027-03-01', end: '2027-03-31', goal: '', finished: false, updatedAt: T0.toISOString() }, { id: 'p2', name: 'April', start: '2027-04-01', end: '2027-04-30', goal: '', finished: false, updatedAt: T0.toISOString() }]
  d.fields = [{ id: 'n', name: 'Tins', type: 'number', updatedAt: T0.toISOString() }]
  d.settings = { extras: true, layouts: [{ id: 'l', name: 'Buy', fields: ['due'] }] }
  return d
}

describe('planner listExport', () => {
  it('file-name: the list name in lower case with hyphens, and the day', () => {
    expect(listFileName('Shopping & errands!', '2027-03-05')).toBe('planner-list-shopping-errands-2027-03-05.json')
    expect(listFileName('***', '2027-03-05')).toBe('planner-list-list-2027-03-05.json')
  })
  it('contents: the list, its live tasks done or not with notes, steps and fields, its area, the plans they use and the custom fields', () => {
    const d = start()
    const file = listExport(d, 'shop')
    expect(file?.lists.map((l) => l.id)).toEqual(['shop'])
    expect(file?.tasks.map((t) => t.title)).toEqual(['Milk', 'Bread'])
    expect(file?.tasks[0]).toMatchObject({ notes: 'Oat', steps: [{ title: 'Check fridge' }], custom: { n: 2 } })
    expect(file?.areas.map((a) => a.id)).toEqual(['home'])
    expect(file?.plans.map((p) => p.id)).toEqual(['p1'])
    expect(file?.fields?.map((f) => f.id)).toEqual(['n'])
    expect(file?.settings).toEqual({ extras: false })
    expect(listExport(d, 'gone')).toBeNull()
    expect(listExport({ ...d, lists: d.lists.map((l) => ({ ...l, deleted: true })) }, 'shop')).toBeNull()
  })
  it('restore: the file reads as a backup, and restoring it adds the list and its tasks while keeping what is there', () => {
    const file = listExport(start(), 'shop')
    const other = sampleData([sampleTask('x', 'tasks', { title: 'Mine' })])
    other.settings = { extras: false, layouts: [{ id: 'm', name: 'Mine', fields: ['notes'] }] }
    const after = restoreData(other, parseJson(exportJson(file!)), T1)
    expect(after.tasks.map((t) => t.title).sort()).toEqual(['Bread', 'Milk', 'Mine'])
    expect(after.lists.find((l) => l.id === 'shop')?.areaId).toBe('home')
    expect(after.settings.layouts?.map((l) => l.id)).toEqual(['m'])
  })
})
