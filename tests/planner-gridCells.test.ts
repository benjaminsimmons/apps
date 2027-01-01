import { describe, expect, it } from 'vitest'
import { cellChanges, cellEditor } from '../src/planner/gridCells.ts'
import { editTask } from '../src/planner/tasks.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'

const start = () => {
  const d = sampleData([sampleTask('a', 'shop', { title: 'Paint', due: '2027-03-09', focusId: 'p', custom: { sup: 'Acme', n: 3, ok: true, kind: 'Gloss' } })])
  d.fields = [
    { id: 'sup', name: 'Supplier', type: 'text', updatedAt: T0.toISOString() }, { id: 'n', name: 'Tins', type: 'number', updatedAt: T0.toISOString() },
    { id: 'ok', name: 'Approved', type: 'check', updatedAt: T0.toISOString() }, { id: 'kind', name: 'Finish', type: 'choice', options: ['Matt', 'Gloss'], updatedAt: T0.toISOString() },
    { id: 'files', name: 'Files', type: 'attachment', updatedAt: T0.toISOString() },
  ]
  d.plans = [{ id: 'p', name: 'Decorate', goal: '', start: '2027-01-01', end: '2027-02-01', finished: true, updatedAt: T0.toISOString() },
    { id: 'q', name: 'Garden', goal: '', start: '2027-03-01', end: '2027-04-01', finished: false, updatedAt: T0.toISOString() }]
  return d
}

describe('planner grid cells', () => {
  it('kinds: each field is changed with the right control, holding the task value', () => {
    const d = start()
    const t = d.tasks[0]
    const kind = (f: Parameters<typeof cellEditor>[2]) => [cellEditor(d, t, f).kind, cellEditor(d, t, f).value]
    expect(kind('title')).toEqual(['text', 'Paint'])
    expect(kind('due')).toEqual(['date', '2027-03-09'])
    expect(kind('remind')).toEqual(['datetime', ''])
    expect(kind('repeat')).toEqual(['choice', 'none'])
    expect(kind('priority')).toEqual(['choice', ''])
    expect(kind('custom:sup')).toEqual(['text', 'Acme'])
    expect(kind('custom:n')).toEqual(['number', '3'])
    expect(kind('custom:ok')).toEqual(['check', true])
    expect(kind('custom:kind')).toEqual(['choice', 'Gloss'])
    expect(['steps', 'code', 'custom:files', 'custom:gone'].map((f) => cellEditor(d, t, f as never).kind)).toEqual(['none', 'none', 'none', 'none'])
    expect(cellEditor(d, { ...t, repeat: 'custom', repeatRule: { every: 2, unit: 'weeks' } }, 'repeat').kind).toBe('none')
  })
  it('options: lists, open plans with the task own plan, sizes and drop-down options to choose from', () => {
    const d = start()
    const labels = (f: Parameters<typeof cellEditor>[2]) => cellEditor(d, d.tasks[0], f).options?.map((o) => o.label)
    expect(labels('list')).toEqual(['Tasks', 'Shopping'])
    expect(labels('focus')).toEqual(['No Focus plan', 'Decorate', 'Garden'])
    expect(cellEditor(d, { ...d.tasks[0], focusId: null }, 'focus').options?.map((o) => o.label)).toEqual(['No Focus plan', 'Garden'])
    expect(labels('size')).toEqual(['No size', 'H', 'M', 'L'])
    expect(labels('custom:kind')).toEqual(['None', 'Matt', 'Gloss'])
  })
  it('changes: a new value saves through editTask, and blank clears the field', () => {
    let d = start()
    const save = (f: Parameters<typeof cellChanges>[0], v: string | boolean) => { d = editTask(d, 'a', cellChanges(f, v), T1) }
    save('title', 'Paint the shed')
    save('due', '')
    save('custom:n', '4')
    save('custom:ok', false)
    save('custom:sup', '')
    save('custom:kind', 'Matt')
    save('focus', 'q')
    save('size', 'M')
    save('list', 'tasks')
    const t = d.tasks[0]
    expect([t.title, t.due, t.focusId, t.estimate, t.listId, t.updatedAt]).toEqual(['Paint the shed', null, 'q', 'M', 'tasks', T1.toISOString()])
    expect(t.custom).toEqual({ n: 4, kind: 'Matt' })
    expect(cellChanges('steps', 'x')).toEqual({})
  })
  it('waiting: a cell chooses what the task waits for, and blank clears it', () => {
    const d = start()
    expect(cellEditor(d, { ...d.tasks[0], waiting: 'build' }, 'waiting')).toMatchObject({ kind: 'choice', value: 'build' })
    expect(cellEditor(d, d.tasks[0], 'waiting').options?.map((o) => o.label)).toEqual(['Nothing', 'Plan to approve', 'Build to check'])
    expect([cellChanges('waiting', 'plan'), cellChanges('waiting', '')]).toEqual([{ waiting: 'plan' }, { waiting: null }])
  })
  it('focus-app: App Builder offers sprints and Planner offers Focus plans', () => {
    const t = sampleTask('a', 'tasks')
    const d = sampleData([t])
    const plan = (id: string, sprint?: boolean) => ({ id, name: id, goal: '', start: '2027-01-01', end: '2027-01-31', finished: false, sprint, updatedAt: '2027-01-01T00:00:00.000Z' })
    d.plans = [plan('Faster', true), plan('Garden')]
    const labels = (app?: string) => cellEditor(d, t, 'focus', app).options?.map((o) => o.label)
    expect([labels(), labels('builder')]).toEqual([['No Focus plan', 'Garden'], ['No Focus plan', 'Faster']])
  })
})
