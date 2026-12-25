import { describe, expect, it } from 'vitest'
import { addSearch, cellText, conditionProblem, gridColumns, deleteSearch, editSearch, liveSearches, runSearch, searchFields } from '../src/planner/query.ts'
import { exportJson, mergeData, parseJson, restoreData } from '../src/planner/transfer.ts'
import type { Condition, PlannerData, SavedSearch } from '../src/planner/types.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'

const T2 = new Date('2027-03-03T00:00:00.000Z')
function data(): PlannerData {
  return {
    ...sampleData([
      sampleTask('a', 'tasks', { title: 'Pay the invoice', due: '2026-12-22', important: true, custom: { sup: 'Acme', cost: 40, paid: true, by: '2027-01-05' } }),
      sampleTask('b', 'shop', { title: 'Buy paint', notes: 'Invoice from Bunnings', due: '2027-01-10', custom: { sup: 'Bunnings', cost: 120 } }),
      sampleTask('c', 'tasks', { title: 'Old invoice', done: true, completedAt: '2026-12-01T00:00:00.000Z', steps: [{ id: 's', title: 'Find the receipt', done: false }] }),
      sampleTask('d', 'tasks', { title: 'Call Mum', priority: 'high', focusId: 'p' }),
    ]),
    plans: [{ id: 'p', name: 'Week plan', goal: '', start: '2026-12-21', end: '2026-12-27', finished: false, updatedAt: T0.toISOString() }],
    fields: [
      { id: 'sup', name: 'Supplier', type: 'choice', options: ['Acme', 'Bunnings'], updatedAt: T0.toISOString() },
      { id: 'cost', name: 'Cost', type: 'number', updatedAt: T0.toISOString() },
      { id: 'paid', name: 'Paid', type: 'check', updatedAt: T0.toISOString() },
      { id: 'by', name: 'Pay by', type: 'date', updatedAt: T0.toISOString() },
      { id: 'gone', name: 'Old', type: 'text', deleted: true, updatedAt: T0.toISOString() },
    ],
  }
}
const c = (field: string, part: Partial<Condition> = {}): Condition => ({ id: field, field, ...part })
const search = (groups: Condition[][], done: SavedSearch['done'] = 'open'): SavedSearch => ({ id: 'x', name: 'x', done, groups, updatedAt: T0.toISOString() })
const ids = (d: PlannerData, s: SavedSearch) => runSearch(d, s).map((t) => t.id)

describe('planner advanced search', () => {
  it('fields: built-in fields, then each live custom field with its own kind', () => {
    const f = searchFields(data())
    expect(f.map((x) => [x.key, x.label, x.kind])).toEqual([
      ['title', 'Title', 'text'], ['notes', 'Notes', 'text'], ['words', 'Title or notes', 'text'], ['doneWhen', 'Done when', 'text'], ['steps', 'Steps', 'text'],
      ['list', 'List', 'choice'], ['area', 'Area', 'choice'], ['focus', 'Focus plan', 'choice'], ['priority', 'Priority', 'choice'],
      ['due', 'Due date', 'date'], ['completed', 'Completed', 'date'], ['important', 'Starred', 'check'], ['waiting', 'Waiting for you', 'choice'],
      ['custom:sup', 'Supplier', 'choice'], ['custom:cost', 'Cost', 'number'], ['custom:paid', 'Paid', 'check'], ['custom:by', 'Pay by', 'date'],
    ])
    expect(f.find((x) => x.key === 'list')?.options).toEqual([{ value: 'tasks', label: 'Tasks' }, { value: 'shop', label: 'Shopping' }])
    expect(f.find((x) => x.key === 'custom:sup')?.options).toEqual([{ value: 'Acme', label: 'Acme' }, { value: 'Bunnings', label: 'Bunnings' }])
  })
  it('words ("Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"): Title or notes finds the words in either, as the search box does', () => {
    expect(ids(data(), search([[c('words', { text: ' INVOICE ' })]], 'all'))).toEqual(['a', 'b', 'c'])
    expect(ids(data(), search([[c('words', { text: 'invoice' }), c('list', { values: ['tasks'] })]]))).toEqual(['a'])
    expect(ids(data(), search([[c('words', { text: 'bunnings' })]]))).toEqual(['b'])
    expect(conditionProblem(data(), c('words', { text: 'x' }))).toBeNull()
    expect(gridColumns(data(), null).map((col) => col.field)).not.toContain('words')
  })
  it('done: open, done, or both, applied to the whole search; no conditions finds every task', () => {
    expect(ids(data(), search([]))).toEqual(['a', 'b', 'd'])
    expect(ids(data(), search([], 'done'))).toEqual(['c'])
    expect(ids(data(), search([[]], 'all'))).toEqual(['a', 'b', 'c', 'd'])
  })
  it('text: contains, ignoring case, in title, notes or step titles', () => {
    expect(ids(data(), search([[c('title', { text: 'INVOICE' })]], 'all'))).toEqual(['a', 'c'])
    expect(ids(data(), search([[c('notes', { text: 'invoice' })]]))).toEqual(['b'])
    expect(ids(data(), search([[c('steps', { text: 'receipt' })]], 'all'))).toEqual(['c'])
  })
  it('between: dates and numbers, with either end left blank', () => {
    expect(ids(data(), search([[c('due', { from: '2026-12-21', to: '2027-01-03' })]]))).toEqual(['a'])
    expect(ids(data(), search([[c('due', { from: '2027-01-01' })]]))).toEqual(['b'])
    expect(ids(data(), search([[c('custom:cost', { to: '50' })]]))).toEqual(['a'])
    expect(ids(data(), search([[c('custom:by', { from: '2027-01-01', to: '2027-01-31' })]]))).toEqual(['a'])
    expect(ids(data(), search([[c('completed', { to: '2026-12-15' })]], 'all'))).toEqual(['c'])
  })
  it('any-of and yes-or-no', () => {
    expect(ids(data(), search([[c('list', { values: ['shop'] })]]))).toEqual(['b'])
    expect(ids(data(), search([[c('custom:sup', { values: ['Acme', 'Bunnings'] })]]))).toEqual(['a', 'b'])
    expect(ids(data(), search([[c('focus', { values: ['p'] })]]))).toEqual(['d'])
    expect(ids(data(), search([[c('priority', { values: ['high'] })]]))).toEqual(['d'])
    expect(ids(data(), search([[c('custom:paid', { yes: true })]]))).toEqual(['a'])
    expect(ids(data(), search([[c('important', { yes: false })]]))).toEqual(['b', 'd'])
  })
  it('and-or: every condition in a group, any group', () => {
    const both = [c('list', { values: ['tasks'] }), c('title', { text: 'invoice' })]
    expect(ids(data(), search([both]))).toEqual(['a'])
    expect(ids(data(), search([both, [c('custom:sup', { values: ['Bunnings'] })]]))).toEqual(['a', 'b'])
  })
  it('problems: a bad condition says what is wrong and matches nothing', () => {
    const d = data()
    expect(conditionProblem(d, c('due', { from: '2027-02-01', to: '2027-01-01' }))).toBe('The end date is before the start.')
    expect(conditionProblem(d, c('custom:cost', { from: 'ten' }))).toBe('Write a number.')
    expect(conditionProblem(d, c('custom:gone', { text: 'x' }))).toBe('This field has been deleted.')
    expect(conditionProblem(d, c('list', { values: [] }))).toBe('Choose at least one.')
    expect(conditionProblem(d, c('due', { from: '2027-02-30' }))).toBe('Choose a real date.')
    expect(conditionProblem(d, c('title', { text: 'x' }))).toBeNull()
    expect(ids(d, search([[c('custom:gone', { text: 'x' })], [c('list', { values: ['shop'] })]]))).toEqual(['b'])
  })
  it('saved: add, rename, edit and delete, each with its own change time', () => {
    let d = addSearch(data(), { name: ' Overdue work ', done: 'open', groups: [[c('title', { text: 'pay' })]] }, 's1', T0)
    expect(liveSearches(d).map((s) => [s.name, s.updatedAt])).toEqual([['Overdue work', T0.toISOString()]])
    expect(() => addSearch(d, { name: 'overdue work', done: 'open', groups: [] }, 's2', T0)).toThrow('already')
    expect(() => addSearch(d, { name: ' ', done: 'open', groups: [] }, 's2', T0)).toThrow()
    d = editSearch(d, 's1', { name: 'Bills', done: 'all', show: 'grid', layoutId: 'l' }, T1)
    expect(liveSearches(d)[0]).toMatchObject({ name: 'Bills', done: 'all', show: 'grid', layoutId: 'l', updatedAt: T1.toISOString() })
    d = deleteSearch(d, 's1', T2)
    expect(liveSearches(d)).toEqual([])
    expect(d.searches?.[0]).toMatchObject({ deleted: true, updatedAt: T2.toISOString() })
  })
  it('limits: a search too big to save is refused, never cut short', () => {
    const many = Array.from({ length: 31 }, (_, i) => c('title', { id: 'c' + i, text: '' }))
    expect(() => addSearch(data(), { name: 'Big', done: 'open', groups: [many] }, 's1', T0)).toThrow('A group can have at most 30 conditions.')
    const groups = Array.from({ length: 21 }, () => [c('title', { text: '' })])
    const d = addSearch(data(), { name: 'Ok', done: 'open', groups: [] }, 's1', T0)
    expect(() => editSearch(d, 's1', { groups }, T1)).toThrow('A search can have at most 20 groups.')
  })
  it('claude-numbers: a number limit written as a number is read as that number', () => {
    const raw = JSON.parse(exportJson(addSearch(data(), { name: 'Cheap', done: 'open', groups: [] }, 's1', T0)))
    raw.searches[0].groups = [[{ id: 'k', field: 'custom:cost', from: 5, to: 50 }]]
    const read = parseJson(JSON.stringify(raw))
    expect(read.searches?.[0].groups[0][0]).toEqual({ id: 'k', field: 'custom:cost', from: '5', to: '50' })
    expect(runSearch(read, read.searches![0]).map((t) => t.id)).toEqual(['a'])
  })
  it('older-file: a file with no saved searches opens and saves unchanged', () => {
    const text = exportJson(parseJson(exportJson(data())))   // as Planner writes it
    expect(exportJson(parseJson(text))).toBe(text)
    expect(exportJson(mergeData(parseJson(text), parseJson(text)))).toBe(text)
    expect(parseJson(text).searches).toBeUndefined()
  })
  it('two-devices: searches saved or changed on two devices are all kept, the newest change to each winning', () => {
    const base = addSearch(data(), { name: 'Bills', done: 'open', groups: [] }, 's1', T0)
    const mac = addSearch(editSearch(base, 's1', { name: 'Bills to pay' }, T1), { name: 'Mac one', done: 'open', groups: [] }, 's2', T1)
    const phone = addSearch(editSearch(base, 's1', { done: 'done' }, T2), { name: 'Phone one', done: 'open', groups: [] }, 's3', T1)
    for (const m of [mergeData(mac, phone), mergeData(phone, mac)]) {
      expect(liveSearches(m).map((s) => s.name).sort()).toEqual(['Bills', 'Mac one', 'Phone one'])
      expect(liveSearches(m).find((s) => s.id === 's1')?.done).toBe('done')
    }
  })
  it('file: saved searches are read back as they were, bad ones are left out, and a backup brings them back', () => {
    const saved = addSearch(data(), { name: 'Bills', done: 'all', groups: [[c('custom:sup', { values: ['Acme'] }), c('due', { from: '2027-01-01' })]] }, 's1', T0)
    const back = parseJson(exportJson(saved))
    expect(back.searches).toEqual(saved.searches)
    const raw = JSON.parse(exportJson(saved))
    raw.searches.push({ id: 'bad', updatedAt: T0.toISOString() }, { id: 'odd', name: 'Odd', done: 'maybe', groups: 'x', later: 1, updatedAt: T0.toISOString() })
    const read = parseJson(JSON.stringify(raw))
    expect(read.searches?.map((s) => [s.name, s.done, s.groups.length])).toEqual([['Bills', 'all', 1], ['Odd', 'open', 0]])
    expect((read.searches?.[1] as unknown as { later: number }).later).toBe(1)
    const restored = restoreData(data(), saved, T2)
    expect(liveSearches(restored).map((s) => [s.name, s.updatedAt])).toEqual([['Bills', T2.toISOString()]])
  })
  it('grid-columns: one column for each field of the layout, in its order, Steps too; every field without one; planning fields only with the extras on', () => {
    const d = sampleData()
    d.fields = [{ id: 'sup', name: 'Supplier', type: 'text', updatedAt: T0.toISOString() }]
    d.settings = { ...d.settings, layouts: [{ id: 'l', name: 'Check', fields: ['steps', 'custom:sup', 'priority', 'due'] }] }
    expect(gridColumns(d, 'l').map((c) => c.label)).toEqual(['Steps', 'Supplier', 'Due date'])
    d.settings.extras = true
    expect(gridColumns(d, 'l').map((c) => c.label)).toEqual(['Steps', 'Supplier', 'Priority', 'Due date'])
    expect(gridColumns(d, null).map((c) => c.field)).toEqual(['list', 'due', 'remind', 'repeat', 'notes', 'doneWhen', 'waiting', 'priority', 'focus', 'size', 'tokens', 'code', 'steps', 'custom:sup'])
    const t = sampleTask('a', 'tasks', { steps: [{ id: 's1', title: 'One', done: true }, { id: 's2', title: 'Two', done: false }] })
    expect(cellText(d, t, 'steps')).toBe('1 of 2')
  })
  it('code-cell: a grid cell for Spec cards and branch shows the branch, then the card names', () => {
    // "Planner: link a task's spec cards and branch"
    const d = sampleData([sampleTask('a', 'tasks', { specCards: 'planner-paste\nstyles.md', branch: 'paste-steps' }), sampleTask('b', 'tasks')])
    expect(cellText(d, d.tasks[0], 'code')).toBe('paste-steps, planner-paste, styles.md')
    expect(cellText(d, d.tasks[1], 'code')).toBe('')
  })
  it('waiting: a search finds tasks by what they wait for, and the grid shows its name', () => {
    // "Show what Claude is waiting for me to review and approve"
    const d = sampleData([sampleTask('a', 'tasks', { waiting: 'plan' }), sampleTask('b', 'tasks', { waiting: 'build' }), sampleTask('d', 'tasks')])
    expect(runSearch(d, { done: 'open', groups: [[{ id: 'c1', field: 'waiting', values: ['plan', 'build'] }]] }).map((t) => t.id)).toEqual(['a', 'b'])
    expect(runSearch(d, { done: 'open', groups: [[{ id: 'c1', field: 'waiting', values: [''] }]] }).map((t) => t.id)).toEqual(['d'])
    expect(cellText(d, d.tasks[1], 'waiting')).toBe('Build to check')
  })
})
