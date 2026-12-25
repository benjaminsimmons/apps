import { describe, expect, it } from 'vitest'
import { loadData, saveData } from '../src/planner/persist.ts'
import { exportCsv, exportJson, mergeData, parseJson, restoreData } from '../src/planner/transfer.ts'
import type { PlannerData } from '../src/planner/types.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'

const [t0, t1] = [T0.toISOString(), T1.toISOString()]
const read = (extra: object, settings: object = {}): PlannerData =>
  parseJson(JSON.stringify({ ...sampleData([sampleTask('a', 'tasks')]), settings: { extras: false, ...settings }, ...extra }))
const part = (d: PlannerData, key: string): unknown => (d as unknown as Record<string, unknown>)[key]
const rec = (id: string, updatedAt: string, v: string) => ({ id, updatedAt, v })

describe('planner custom fields in the file', () => {
  it('older-file: a file with none of the new parts opens and saves unchanged', () => {
    const text = exportJson(sampleData([sampleTask('a', 'tasks')]))
    expect(exportJson(parseJson(text))).toBe(text)
    expect(exportJson(mergeData(parseJson(text), parseJson(text)))).toBe(text)
  })
  it('round-trip: fields, of known and later types, and their values are read back as they were', () => {
    const fields = [{ id: 's', name: 'Shop', type: 'choice', options: ['Acme'], rank: 1, updatedAt: t0 }, { id: 'f', name: 'Files', type: 'attachment', later: 1, updatedAt: t0 }]
    const d = read({ fields, tasks: [sampleTask('a', 'tasks', { custom: { s: 'Acme', gone: 3 } })] })
    expect(d.fields).toEqual(fields)
    expect(d.tasks[0].custom).toEqual({ s: 'Acme', gone: 3 })
  })
  it('bad-parts: a fields part that is not a list, and a bad value or options, do not stop the file opening', () => {
    expect(read({ fields: 'x' }).fields).toBeUndefined()
    expect(read({ fields: [{ id: 's', name: 'Shop', type: 'choice', options: ['Acme', 3], updatedAt: t0 }, 7, { id: 'x' }] }).fields).toEqual(
      [{ id: 's', name: 'Shop', type: 'choice', options: ['Acme'], updatedAt: t0 }])
    expect(read({ tasks: [{ ...sampleTask('a', 'tasks'), custom: [1] }] }).tasks[0].custom).toBeUndefined()
  })
  it('two-devices: fields added or changed on two devices are all kept, the newest change to each winning', () => {
    const field = (id: string, name: string, updatedAt: string) => ({ id, name, type: 'text' as const, updatedAt })
    const mac = read({ fields: [field('s', 'Supplier', t1), field('c', 'Cost', t0)] })
    const phone = read({ fields: [field('s', 'Maker', t0), { ...field('c', 'Cost', t1), deleted: true }, field('n', 'New', t0)] })
    for (const m of [mergeData(mac, phone), mergeData(phone, mac)])
      expect(m.fields?.map((f) => [f.id, f.name, f.deleted === true]).sort()).toEqual([['c', 'Cost', true], ['n', 'New', false], ['s', 'Supplier', false]])
    expect(mergeData(mac, read({})).fields).toEqual(mac.fields)
    expect(mergeData(read({}), mac).fields).toEqual(mac.fields)
  })
  it('restore: a backup brings its fields back', () => {
    const backup = read({ fields: [{ id: 's', name: 'Supplier', type: 'text', updatedAt: t0 }] })
    const now = read({ fields: [{ id: 's', name: 'Supplier', type: 'text', deleted: true, updatedAt: t0 }] })
    expect(restoreData(now, backup, T1).fields).toEqual([{ id: 's', name: 'Supplier', type: 'text', updatedAt: t1 }])
  })
  it('spreadsheet: one column for each live field, after the others', () => {
    const d = read({
      fields: [{ id: 'c', name: 'Cost', type: 'number', rank: 2, updatedAt: t0 }, { id: 'o', name: 'Approved', type: 'check', rank: 1, updatedAt: t0 }, { id: 'x', name: 'Old', type: 'text', deleted: true, updatedAt: t0 }],
      tasks: [sampleTask('a', 'tasks', { custom: { c: 12.5, o: true, x: 'y' } })],
    })
    const [head, row] = exportCsv(d).trim().split(/\r?\n/)
    expect(head.endsWith('Created,Completed,Approved,Cost')).toBe(true)
    expect(row.endsWith(',yes,12.5')).toBe(true)
  })
})

describe('planner keeps parts of the file it does not know', () => {
  const later = { attachments: [rec('p', t0, 'photo')], future: { on: true } }
  const settings = { density: 'tight', layouts: [{ id: 'l', name: 'Short', fields: ['due', 'custom:s', 'later-field'], columns: 2 }] }
  it('read: top-level parts, settings, layout fields and step fields are all kept', () => {
    const d = read({ ...later, tasks: [{ ...sampleTask('a', 'tasks'), steps: [{ id: 's', title: 'S', done: false, when: 'x' }] }] }, settings)
    expect(part(d, 'attachments')).toEqual(later.attachments)
    expect(part(d, 'future')).toEqual({ on: true })
    expect(d.settings).toMatchObject(settings)
    expect(d.tasks[0].steps[0]).toEqual({ id: 's', title: 'S', done: false, when: 'x' })
    expect(exportJson(parseJson(exportJson(d)))).toBe(exportJson(d))
  })
  it('merge: unknown records merge by change time; another unknown part is taken from the saved file', () => {
    const page = read({ attachments: [rec('p', t1, 'mine'), rec('q', t0, 'old')], future: 1 }, { density: 'old' })
    const saved = read({ attachments: [rec('p', t0, 'theirs'), rec('q', t1, 'new'), rec('r', t0, 'added')], future: 2, only: 'saved' }, { density: 'new' })
    const m = mergeData(page, saved)
    expect(part(m, 'attachments')).toEqual([rec('p', t1, 'mine'), rec('q', t1, 'new'), rec('r', t0, 'added')])
    expect([part(m, 'future'), part(m, 'only')]).toEqual([2, 'saved'])
    expect(m.settings).toMatchObject({ density: 'new' })
    expect(part(mergeData(page, read({})), 'future')).toBe(1)
    expect(mergeData(page, read({})).settings).toMatchObject({ density: 'old' })
  })
  it('settings-time: an unknown setting with a change time is merged by that time', () => {
    const newer = read({}, { density: 'newer', changed: { density: t1 } })
    const older = read({}, { density: 'older', changed: { density: t0 } })
    for (const m of [mergeData(newer, older), mergeData(older, newer)]) expect(m.settings).toMatchObject({ density: 'newer' })
  })
  it('restore: unknown records come back from a backup', () => {
    const out = restoreData(read({ attachments: [{ ...rec('p', t0, 'photo'), deleted: true }] }), read(later), T1)
    expect(part(out, 'attachments')).toEqual([rec('p', t1, 'photo')])
    expect(part(out, 'future')).toEqual({ on: true })
  })
  it("claude: Claude's older copy never replaces the person's own unknown parts, and its new records arrive", async () => {
    const files: Record<string, string> = {
      'planner.json': exportJson(read({ attachments: [rec('p', t0, 'photo')], future: 'mine' })),
      'planner-claude.json': exportJson(read({ attachments: [rec('c', t0, 'from Claude')], future: 'stale', fields: [{ id: 's', name: 'Supplier', type: 'text', updatedAt: t0 }] })),
    }
    const store: TextStore = { kind: 'browser', label: 'Test', read: async (n) => files[n] ?? null, write: async (n, t) => { files[n] = t } }
    const d = await loadData(store, T1)
    expect(part(d, 'future')).toBe('mine')
    expect(part(d, 'attachments')).toEqual([rec('p', t0, 'photo'), rec('c', t0, 'from Claude')])
    expect(d.fields?.map((f) => f.name)).toEqual(['Supplier'])
    await saveData(store, d)
    expect(part(parseJson(files['planner.json']), 'attachments')).toEqual(part(d, 'attachments'))
  })
})
