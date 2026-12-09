import { describe, expect, it } from 'vitest'
import { parseCsv } from '../src/shared/csv.ts'
import { PlannerError } from '../src/planner/lists.ts'
import { CSV_HEADER, exportCsv, exportJson, mergeData, parseJson } from '../src/planner/transfer.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

describe('planner transfer', () => {
  it('export-json', () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    expect(exportJson(d)).toBe(JSON.stringify(d, null, 2))
  })
  it('parse-json', () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    expect(parseJson(exportJson(d))).toEqual(d)
    const odd = { ...d, settings: {} }
    expect(parseJson(JSON.stringify(odd)).settings.extras).toBe(false)
  })
  it('parse-json-bad', () => {
    for (const bad of ['not json', '[]', '{"version":2,"lists":[],"tasks":[],"areas":[],"plans":[],"settings":{}}', '{"version":1,"lists":[]}', 'null'])
      expect(() => parseJson(bad)).toThrow(new PlannerError('This file is not a Planner backup.'))
  })
  it('merge', () => {
    const mine = sampleData([sampleTask('a', 'tasks', { title: 'old', updatedAt: '2027-01-01T00:00:00.000Z' })])
    mine.settings = { extras: true }
    const theirs = sampleData([sampleTask('a', 'tasks', { title: 'new', updatedAt: '2027-05-01T00:00:00.000Z' }), sampleTask('b', 'shop')])
    theirs.areas = [{ id: 'h', name: 'Home', updatedAt: '2027-01-01T00:00:00.000Z' }]
    const m = mergeData(mine, theirs)
    expect(m.tasks.map((t: { title: string }) => t.title)).toEqual(['new', 'Task b'])
    expect(m.areas).toHaveLength(1)
    expect(m.settings).toEqual({ extras: true })
    expect(m.version).toBe(1)
  })
  it('csv-header', () => {
    expect(CSV_HEADER).toEqual(['Title', 'List', 'Done', 'Due', 'Important', 'My Day', 'Repeat', 'Notes', 'Steps', 'Priority', 'Focus plan', 'Created', 'Completed'])
  })
  it('csv-rows', () => {
    const d = sampleData([
      sampleTask('a', 'shop', {
        title: 'Buy milk', done: true, due: '2027-03-04', important: true, myDay: '2027-03-02', repeat: 'weekly', notes: 'Full cream, 2L',
        steps: [{ id: 's1', title: 'Check fridge', done: true }, { id: 's2', title: 'Go', done: false }], priority: 'high', focusId: 'p1',
        completedAt: '2027-03-02T10:00:00.000Z',
      }),
      sampleTask('b', 'tasks'),
      sampleTask('c', 'tasks', { deleted: true }),
    ])
    d.plans = [{ id: 'p1', name: 'Week plan', goal: '', start: '2027-03-01', end: '2027-03-07', finished: false, updatedAt: '2027-03-01T00:00:00.000Z' }]
    const rows = parseCsv(exportCsv(d))
    expect(rows).toEqual([
      CSV_HEADER,
      ['Buy milk', 'Shopping', 'yes', '2027-03-04', 'yes', '2027-03-02', 'weekly', 'Full cream, 2L', '[x] Check fridge; [ ] Go', 'high', 'Week plan', '2027-03-01T00:00:00.000Z', '2027-03-02T10:00:00.000Z'],
      ['Task b', 'Tasks', 'no', '', 'no', '', '', '', '', '', '', '2027-03-01T00:00:00.000Z', ''],
    ])
  })
})
