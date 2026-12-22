import { describe, expect, it } from 'vitest'
import { parseCsv } from '../src/shared/csv.ts'
import { PlannerError } from '../src/planner/lists.ts'
import { CSV_HEADER, exportCsv, exportJson, mergeData, restoreData, parseJson } from '../src/planner/transfer.ts'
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
  it('parse-move-buttons', () => {
    const d = sampleData()
    expect(parseJson(exportJson({ ...d, settings: { ...d.settings, moveButtons: true } })).settings.moveButtons).toBe(true)
    const raw = JSON.parse(exportJson(d)) as { settings: Record<string, unknown> }
    raw.settings.moveButtons = 'yes'
    expect('moveButtons' in parseJson(JSON.stringify(raw)).settings).toBe(false)
  })
  it('parse-layouts', () => {
    const d = sampleData()
    expect(parseJson(exportJson(d)).settings).toEqual({ extras: false })
    const raw = JSON.parse(exportJson(d))
    raw.settings = { extras: true, layouts: [
      { id: 'a', name: 'Checklist', fields: ['notes', 'nonsense', 'steps', 7] },
      { id: 'b', name: 'No fields' },
      { id: 3, name: 'Number id', fields: [] }, 'bad', null,
    ] }
    expect(parseJson(JSON.stringify(raw)).settings).toEqual({ extras: true, layouts: [
      { id: 'a', name: 'Checklist', fields: ['notes', 'nonsense', 'steps'] },
      { id: 'b', name: 'No fields', fields: [] },
    ] })
    raw.settings.layouts = 'odd'
    expect(parseJson(JSON.stringify(raw)).settings).toEqual({ extras: true })
    const withList = sampleData()
    withList.lists[0] = { ...withList.lists[0], layoutId: 'a' }
    expect(parseJson(exportJson(withList)).lists[0].layoutId).toBe('a')
  })
  it('parse-json-records', () => {
    const d = sampleData([sampleTask('a', 'tasks', { steps: [{ id: 's1', title: 'Step one', done: true }] })])
    const raw = JSON.parse(exportJson(d))
    const when = '2027-01-01T00:00:00.000Z'
    raw.tasks.push(
      { id: 'x', listId: 'tasks', title: 'Hand typed', updatedAt: when, repeat: 'hourly', steps: [{ id: 's', title: 'Step' }, 'bad', null] },
      { id: 7, listId: 'tasks', title: 'Number id', updatedAt: when },
      { id: 'y', title: 'No list', updatedAt: when },
      'junk', null,
    )
    raw.lists.push({ id: 'l2', updatedAt: when })
    raw.areas.push({ id: 'ar', name: 'Home', updatedAt: when, deleted: true }, { name: 'No id' })
    raw.plans.push({ id: 'p', name: 'Tax time', start: '2027-03-01', end: '2027-03-14', updatedAt: when }, { id: 'q', name: 'No dates', updatedAt: when })
    const out = parseJson(JSON.stringify(raw))
    expect(out.tasks.map((t) => t.id)).toEqual(['a', 'x'])
    expect(out.tasks[0]).toEqual(d.tasks[0])
    expect(out.tasks[1]).toEqual({
      id: 'x', listId: 'tasks', title: 'Hand typed', updatedAt: when, done: false, important: false, myDay: null, due: null,
      remind: null, repeat: 'none', notes: '', steps: [{ id: 's', title: 'Step', done: false }], priority: '', focusId: null,
      createdAt: when, completedAt: null,
    })
    expect(out.lists).toEqual(d.lists)
    expect(out.areas).toEqual([{ id: 'ar', name: 'Home', updatedAt: when, deleted: true }])
    expect(out.plans).toEqual([{ id: 'p', name: 'Tax time', goal: '', start: '2027-03-01', end: '2027-03-14', finished: false, updatedAt: when }])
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
  it('settings-newest: each setting changed last wins, whichever side it is on', () => {
    const a = { ...sampleData(), settings: { extras: true, changed: { extras: '2027-02-01T00:00:00.000Z', moveButtons: '2027-01-01T00:00:00.000Z' } } }
    const b = { ...sampleData(), settings: { extras: false, moveButtons: true, changed: { extras: '2027-01-01T00:00:00.000Z', moveButtons: '2027-02-01T00:00:00.000Z' } } }
    const both = { extras: true, moveButtons: true, changed: { extras: '2027-02-01T00:00:00.000Z', moveButtons: '2027-02-01T00:00:00.000Z' } }
    expect(mergeData(a, b).settings).toEqual(both)
    expect(mergeData(b, a).settings).toEqual(both)
  })
  it('settings-no-time: settings never changed lose to settings that were, in files from before the times were kept', () => {
    const fresh = { ...sampleData(), settings: { extras: false } }
    const used = { ...sampleData(), settings: { extras: true, layouts: [{ id: 'l', name: 'Short', fields: [] }] } }
    expect(mergeData(fresh, used).settings).toEqual(used.settings)
    expect(mergeData(used, fresh).settings).toEqual(used.settings)
    const off = { ...sampleData(), settings: { extras: false, changed: { extras: '2027-01-01T00:00:00.000Z' } } }
    expect(mergeData(off, used).settings).toEqual({ ...used.settings, ...off.settings })
    expect(mergeData(used, off).settings).toEqual({ ...used.settings, ...off.settings })
  })
  it('settings-times: the times are kept in the file, and odd ones are left out', () => {
    const d = { ...sampleData(), settings: { extras: true, changed: { extras: '2027-01-01T00:00:00.000Z' } } }
    expect(parseJson(exportJson(d)).settings).toEqual(d.settings)
    expect(parseJson(exportJson({ ...d, settings: { extras: true, changed: { ...d.settings.changed, moveButtons: 'zzz' } } })).settings).toEqual(d.settings)
    const raw = JSON.parse(exportJson(d)) as { settings: Record<string, unknown> }
    // A backup written by hand or by an AI may use another form; kept in one form, so the times compare rightly.
    raw.settings.changed = { extras: '2027-01-01T10:00:00+10:00' }
    expect(parseJson(JSON.stringify(raw)).settings.changed).toEqual({ extras: '2027-01-01T00:00:00.000Z' })
    raw.settings.changed = 'odd'
    expect(parseJson(JSON.stringify(raw)).settings).toEqual({ extras: true })
  })
  it('restore-settings: a backup brings back every setting and layout it holds, even when settings were changed here', () => {
    const now = new Date('2027-06-01T00:00:00.000Z')
    const at = now.toISOString()
    const backup = { ...sampleData(), settings: { extras: true, moveButtons: true, changed: { extras: '2027-01-01T00:00:00.000Z' } } }
    expect(restoreData({ ...sampleData(), settings: { extras: false } }, backup, now).settings)
      .toEqual({ extras: true, moveButtons: true, changed: { extras: at, moveButtons: at } })
    const off = { extras: false, changed: { extras: '2026-12-01T00:00:00.000Z' } }
    expect(restoreData({ ...sampleData(), settings: off }, backup, now).settings)
      .toEqual({ extras: true, moveButtons: true, changed: { extras: at, moveButtons: at } })
  })
  it('restore-layouts: layouts in the backup come back, a layout made here after the backup is kept', () => {
    const now = new Date('2027-06-01T00:00:00.000Z')
    const at = now.toISOString()
    const old = '2027-01-01T00:00:00.000Z'
    const backup = { ...sampleData(), settings: { extras: false, layouts: [{ id: 'chk', name: 'Checklist', fields: ['steps' as const] }], changed: { 'layout:chk': old, 'layout:gone': old } } }
    const mine = { ...sampleData(), settings: { extras: false, layouts: [{ id: 'chk', name: 'Renamed', fields: [] }, { id: 'gone', name: 'Deleted in the backup', fields: [] }, { id: 'new', name: 'Made later', fields: [] }], changed: { 'layout:chk': '2027-05-01T00:00:00.000Z', 'layout:gone': '2026-12-01T00:00:00.000Z', 'layout:new': '2027-05-01T00:00:00.000Z' } } }
    const s = restoreData(mine, backup, now).settings
    expect(s.layouts).toEqual([{ id: 'chk', name: 'Checklist', fields: ['steps'] }, { id: 'new', name: 'Made later', fields: [] }])
    expect(s.changed).toEqual({ 'layout:chk': at, 'layout:gone': at, 'layout:new': '2027-05-01T00:00:00.000Z' })
  })
  it('restore-off: a setting the backup has off with no time does not switch off one switched on here', () => {
    const now = new Date('2027-06-01T00:00:00.000Z')
    const mine = { ...sampleData(), settings: { extras: true, changed: { extras: '2027-05-01T00:00:00.000Z' } } }
    expect(restoreData(mine, sampleData(), now).settings).toEqual(mine.settings)
  })
  it('restore-data', () => {
    const now = new Date('2027-06-01T00:00:00.000Z')
    const backup = sampleData([sampleTask('a', 'tasks', { title: 'Buy milk', updatedAt: '2027-01-01T00:00:00.000Z' })])
    const mine = sampleData([
      sampleTask('a', 'tasks', { title: 'Buy milk', deleted: true, updatedAt: '2027-05-01T00:00:00.000Z' }),
      sampleTask('c', 'tasks', { title: 'Added later', updatedAt: '2027-05-02T00:00:00.000Z' }),
    ])
    mine.settings = { extras: true }
    const r = restoreData(mine, backup, now)
    const a = r.tasks.find((t: { id: string }) => t.id === 'a')
    expect(a?.deleted).toBeUndefined()
    expect(a?.updatedAt).toBe(now.toISOString())
    expect(r.tasks.map((t: { id: string }) => t.id)).toEqual(['a', 'c'])
    expect(r.lists.every((l: { updatedAt: string }) => l.updatedAt === now.toISOString())).toBe(true)
    expect(r.settings).toEqual({ extras: true })
    expect(backup.tasks[0].updatedAt).toBe('2027-01-01T00:00:00.000Z')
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
  it('parse-json-rank', () => {
    const d = sampleData([sampleTask('a', 'tasks', { rank: 2 }), sampleTask('b', 'tasks')])
    const text = exportJson(d).replace('"id": "b",', '"id": "b",\n      "rank": "first",')
    const back = parseJson(text)
    expect(back.tasks[0].rank).toBe(2)
    expect('rank' in back.tasks[1]).toBe(false)
  })
  it('parse-json-keeps-unknown', () => {
    const d = sampleData([sampleTask('a', 'tasks', { doneWhen: 'Tests pass' })])
    const raw = JSON.parse(exportJson(d)) as { tasks: Record<string, unknown>[]; lists: Record<string, unknown>[] }
    raw.tasks[0].jiraKey = 'GBI-2643'
    raw.lists[0].worktree = 'C:/dev/reports/GBI-2643-claude-config'
    raw.tasks[0].deleted = 'no'
    const back = parseJson(JSON.stringify(raw))
    expect(back.tasks[0].doneWhen).toBe('Tests pass')
    expect((back.tasks[0] as unknown as Record<string, unknown>).jiraKey).toBe('GBI-2643')
    expect((back.lists[0] as unknown as Record<string, unknown>).worktree).toBe('C:/dev/reports/GBI-2643-claude-config')
    expect('deleted' in back.tasks[0]).toBe(false)
    expect(exportJson(back)).toContain('"jiraKey": "GBI-2643"')
  })
  it('custom-repeat', () => {
    const repeatRule = { every: 2, unit: 'weeks' as const, days: [1, 3] }
    const d = sampleData([sampleTask('a', 'shop', { title: 'Bins', repeat: 'custom', repeatRule })])
    expect(parseJson(exportJson(d))).toEqual(d)
    expect(parseCsv(exportCsv(d))[1][6]).toBe('Every 2 weeks on Mon, Wed')
    const bad = parseJson(exportJson(sampleData([sampleTask('a', 'shop', { repeat: 'custom', repeatRule: { every: 0, unit: 'weeks' } })]))).tasks[0]
    expect([bad.repeat, 'repeatRule' in bad]).toEqual(['none', false])
    const stray = parseJson(exportJson(sampleData([sampleTask('a', 'shop', { repeat: 'weekly', repeatRule })]))).tasks[0]
    expect([stray.repeat, 'repeatRule' in stray]).toEqual(['weekly', false])
  })
  it('spec-cards-branch: a task\'s spec cards and branch, and the repository setting, are kept in the backup; odd ones are left out', () => {
    // "Planner: link a task's spec cards and branch"
    const d = { ...sampleData([sampleTask('a', 'tasks', { specCards: 'planner-paste', branch: 'paste-steps' })]), settings: { extras: true, repo: 'octo/planner' } }
    const back = parseJson(exportJson(d))
    expect(back.tasks[0]).toMatchObject({ specCards: 'planner-paste', branch: 'paste-steps' })
    expect(back.settings.repo).toBe('octo/planner')
    const raw = JSON.parse(exportJson(d)) as { tasks: Record<string, unknown>[]; settings: Record<string, unknown> }
    raw.tasks[0].specCards = 3
    raw.tasks[0].branch = '  '
    raw.settings.repo = 7
    const odd = parseJson(JSON.stringify(raw))
    expect('specCards' in odd.tasks[0]).toBe(false)
    expect('branch' in odd.tasks[0]).toBe(false)
    expect('repo' in odd.settings).toBe(false)
  })
  it("task-layout: a task's own layout is kept from a backup, and anything but text is dropped", () => {
    const d = sampleData([sampleTask('a', 'shop', { layoutId: 'l' }), sampleTask('b', 'shop')])
    const back = parseJson(exportJson(d))
    expect([back.tasks[0].layoutId, 'layoutId' in back.tasks[1]]).toEqual(['l', false])
    const odd = JSON.parse(exportJson(d)) as { tasks: Record<string, unknown>[] }
    odd.tasks[0].layoutId = 5
    expect('layoutId' in parseJson(JSON.stringify(odd)).tasks[0]).toBe(false)
  })
})
