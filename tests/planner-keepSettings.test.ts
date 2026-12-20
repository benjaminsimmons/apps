import { describe, expect, it } from 'vitest'
import { plannerActions } from '../src/planner/actions.ts'
import { loadData, saveData } from '../src/planner/persist.ts'
import { emptyData } from '../src/planner/lists.ts'
import { exportJson, mergeData } from '../src/planner/transfer.ts'
import type { PlannerData } from '../src/planner/types.ts'
import type { TextStore } from '../src/shared/storage.ts'

const T1 = new Date('2027-01-01T09:00:00.000Z')
const T2 = new Date('2027-01-02T09:00:00.000Z')

function mem() {
  const files: Record<string, string> = {}
  const store: TextStore = { kind: 'browser', label: 'Test', read: async (n) => files[n] ?? null, write: async (n, t) => { files[n] = t } }
  return store
}
/** A device: the data on its page, and the app's own actions on it. */
function device(data: PlannerData, now: Date) {
  let n = 0
  const page = { data }
  const actions = plannerActions((change) => { page.data = change(page.data, now); return true }, () => `id${++n}`)
  return { page, actions }
}

describe('planner settings are kept', () => {
  it('every-change: each change records when it was made, and only for what changed', () => {
    const { page, actions } = device(emptyData(T1), T2)
    const changed = (act: () => void) => {
      page.data = { ...page.data, settings: { ...page.data.settings, changed: {} } }
      act()
      return page.data.settings.changed
    }
    const at = T2.toISOString()
    expect(changed(() => actions.extras(true))).toEqual({ extras: at })
    expect(changed(() => actions.moveButtons(true))).toEqual({ moveButtons: at })
    expect(changed(() => actions.addLayout('Short'))).toEqual({ 'layout:id1': at })
    expect(changed(() => actions.addLayout('Other'))).toEqual({ 'layout:id2': at })
    expect(changed(() => actions.editLayout('id1', { name: 'Long' }))).toEqual({ 'layout:id1': at })
    expect(changed(() => actions.deleteLayout('id1'))).toEqual({ 'layout:id1': at })
  })
  it('layout-and-setting: a layout added on one device survives a setting changed later on another that had not seen it', () => {
    const start = emptyData(T1)
    const mac = device(start, T1)
    mac.actions.addLayout('Short')
    const phone = device(start, T2)
    phone.actions.extras(true)
    for (const m of [mergeData(mac.page.data, phone.page.data), mergeData(phone.page.data, mac.page.data)]) {
      expect(m.settings.extras).toBe(true)
      expect(m.settings.layouts?.map((l) => l.name)).toEqual(['Short'])
    }
  })
  it('layouts: a layout deleted or edited on one device is not undone by a copy that had not seen it', () => {
    const start = device(emptyData(T1), T1)
    start.actions.addLayout('Short')
    start.actions.addLayout('Long')
    const later = device(start.page.data, T2)
    later.actions.deleteLayout('id1')
    later.actions.deleteLayout('id2')
    const edited = device(start.page.data, T2)
    edited.actions.editLayout('id2', { name: 'Longer' })
    for (const m of [mergeData(start.page.data, later.page.data), mergeData(later.page.data, start.page.data)]) expect(m.settings.layouts).toEqual([])
    for (const m of [mergeData(start.page.data, edited.page.data), mergeData(edited.page.data, start.page.data)]) {
      expect(m.settings.layouts?.map((l) => l.name)).toEqual(['Short', 'Longer'])
      expect(exportJson(mergeData(m, start.page.data))).toBe(exportJson(m))
    }
  })
  it('setting-on-empty-page: a setting turned on before the folder is opened keeps the layouts in it', async () => {
    const store = mem()
    const file = device(emptyData(T1), T1)
    file.actions.addLayout('Short')
    file.actions.moveButtons(true)
    await saveData(store, file.page.data)
    const page = device(emptyData(T2), T2)
    page.actions.extras(true)
    await saveData(store, mergeData(page.page.data, await loadData(store, T2)))
    const { settings } = await loadData(store, T2)
    expect(settings).toMatchObject({ extras: true, moveButtons: true })
    expect(settings.layouts?.map((l) => l.name)).toEqual(['Short'])
  })
  it('two-devices: a setting changed on one is not put back by the other', async () => {
    const store = mem()
    await saveData(store, emptyData(T1))
    const mac = device(await loadData(store, T1), T2)
    const phone = device(await loadData(store, T1), T1)
    phone.actions.moveButtons(true)
    await saveData(store, phone.page.data)
    mac.actions.addTask('list', 'tasks', 'Water plants')
    await saveData(store, mac.page.data)
    expect((await loadData(store, T2)).settings.moveButtons).toBe(true)
    mac.page.data = mergeData(mac.page.data, await loadData(store, T2))
    expect(mac.page.data.settings.moveButtons).toBe(true)
  })
  it('empty-start: an empty page saved over a file keeps its settings and its renamed first list', async () => {
    const store = mem()
    const d = device(emptyData(T1), T1)
    d.actions.extras(true)
    d.actions.renameList('tasks', 'Chores')
    await saveData(store, d.page.data)
    await saveData(store, emptyData(T2))
    const kept = await loadData(store, T2)
    expect(kept.settings).toMatchObject({ extras: true })
    expect(kept.lists.map((l) => l.name)).toEqual(['Chores'])
  })
  it('hidden-tasks: a task added on an empty page is shown when the file had deleted that list', async () => {
    const store = mem()
    const file = device(emptyData(T1), T1)
    file.actions.addList('Chores')
    file.actions.deleteList('tasks')
    await saveData(store, file.page.data)
    const page = device(emptyData(T2), T2)
    page.actions.addTask('list', 'tasks', 'Water plants')
    const merged = mergeData(page.page.data, await loadData(store, T2))
    expect(merged.lists.filter((l) => !l.deleted).map((l) => l.name).sort()).toEqual(['Chores', 'Tasks'])
    await saveData(store, merged)
    const saved = await loadData(store, T2)
    expect(saved.lists.find((l) => l.id === 'tasks')?.deleted).toBeFalsy()
    // The deleted copy does not win again later, and a merge with nothing new changes nothing.
    expect(mergeData(file.page.data, saved).lists.find((l) => l.id === 'tasks')?.deleted).toBeFalsy()
    expect(exportJson(mergeData(saved, saved))).toBe(exportJson(saved))
  })
  it('odd-date: a deleted list whose date cannot be read still merges, and its task is shown', () => {
    const d = device(emptyData(T1), T1)
    d.actions.addTask('list', 'tasks', 'Water plants')
    const odd = { ...d.page.data, lists: [{ ...d.page.data.lists[0], deleted: true, updatedAt: 'not a date' }] }
    const merged = mergeData(odd, odd)
    expect(merged.lists[0].deleted).toBeFalsy()
    expect(exportJson(mergeData(merged, odd))).toBe(exportJson(merged))
  })
  it('deleted-list: a list deleted with its tasks stays deleted', () => {
    const a = device(emptyData(T1), T1)
    a.actions.addList('Chores')
    a.actions.addTask('list', 'tasks', 'Water plants')
    const before = a.page.data
    const b = device(before, T2)
    b.actions.deleteList('tasks')
    for (const m of [mergeData(before, b.page.data), mergeData(b.page.data, before)]) {
      expect(m.lists.find((l) => l.id === 'tasks')?.deleted).toBe(true)
    }
  })
  it('claude: settings in the copy Claude writes are never taken, even with a later time', async () => {
    const store = mem()
    const mine = device(emptyData(T1), T1)
    mine.actions.addLayout('Short')
    await saveData(store, mine.page.data)
    const claude = { ...mine.page.data, settings: { extras: true, changed: { extras: T2.toISOString() } } }
    await store.write('planner-claude.json', exportJson(claude))
    expect((await loadData(store, T2)).settings).toEqual(mine.page.data.settings)
  })
  it('fast-clock: a change is always later than the one it follows', () => {
    const { page, actions } = device({ ...emptyData(T1), settings: { extras: false, changed: { extras: T2.toISOString() } } }, T1)
    const before = page.data
    actions.extras(true)
    expect(mergeData(before, page.data).settings.extras).toBe(true)
    expect(mergeData(page.data, before).settings.extras).toBe(true)
  })
})
