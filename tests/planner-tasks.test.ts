import { describe, expect, it } from 'vitest'
import { PlannerError } from '../src/planner/lists.ts'
import { MAX_DONE_WHEN, MAX_NOTES, MAX_TITLE, addTask, checkTitle, completeTask, deleteTask, editTask, moveTask } from '../src/planner/tasks.ts'
import type { Task } from '../src/planner/types.ts'
import { T0, T1, sampleData, sampleTask } from './planner-fixtures.ts'

describe('planner tasks', () => {
  it('check-title', () => {
    expect(checkTitle('  Buy milk ')).toBe('Buy milk')
    expect(() => checkTitle(' ')).toThrow(new PlannerError('Write what the task is.'))
    expect(() => checkTitle('x'.repeat(MAX_TITLE + 1))).toThrow('Tasks can be at most 200 characters.')
  })
  it('add-task', () => {
    const d = addTask(sampleData(), 'shop', ' Buy milk ', 'n1', T1)
    expect(d.tasks).toEqual([
      sampleTask('n1', 'shop', { title: 'Buy milk', createdAt: T1.toISOString(), updatedAt: T1.toISOString() }),
    ])
    const e = addTask(d, 'tasks', 'Call the dentist', 'n2', T1, { myDay: '2027-03-02', important: true, due: '2027-03-05' })
    expect(e.tasks[1]).toMatchObject({ id: 'n2', myDay: '2027-03-02', important: true, due: '2027-03-05' })
    expect(() => addTask(d, 'tasks', 'x', 'n3', T1, { due: '2027-02-30' })).toThrow('Choose a real date for the due date.')
  })
  it('add-needs-list', () => {
    expect(() => addTask(sampleData(), 'gone', 'x', 'n', T1)).toThrow(new PlannerError('That list no longer exists.'))
    const d = sampleData([sampleTask('a', 'tasks')])
    d.lists[1] = { ...d.lists[1], deleted: true }
    expect(() => editTask(d, 'a', { listId: 'shop' }, T1)).toThrow('That list no longer exists.')
  })
  it('edit-task', () => {
    const d = sampleData([sampleTask('a', 'tasks', { due: '2027-03-09', notes: 'old' })])
    const r = editTask(d, 'a', { notes: 'new' }, T1)
    expect(r.tasks[0]).toEqual({ ...d.tasks[0], notes: 'new', updatedAt: T1.toISOString() })
    expect(editTask(d, 'a', { due: null }, T1).tasks[0].due).toBeNull()
    expect(editTask(d, 'a', { listId: 'shop', important: true }, T1).tasks[0]).toMatchObject({ listId: 'shop', important: true, due: '2027-03-09' })
    expect(editTask(d, 'zzz', { notes: 'x' }, T1)).toBe(d)
    const del = sampleData([sampleTask('a', 'tasks', { deleted: true })])
    expect(editTask(del, 'a', { notes: 'x' }, T1)).toBe(del)
  })
  it('unflag-clears-rank', () => {
    const d = sampleData([sampleTask('a', 'tasks', { important: true, importantRank: 2 }), sampleTask('b', 'tasks', { importantRank: 5 })])
    expect('importantRank' in editTask(d, 'a', { important: false }, T1).tasks[0]).toBe(false)
    expect(editTask(d, 'a', { notes: 'x' }, T1).tasks[0].importantRank).toBe(2)
    expect('importantRank' in editTask(d, 'b', { notes: 'x' }, T1).tasks[1]).toBe(false)
  })
  it('edit-checks', () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    expect(() => editTask(d, 'a', { title: '' }, T1)).toThrow('Write what the task is.')
    expect(() => editTask(d, 'a', { due: '2027-13-01' }, T1)).toThrow('Choose a real date for the due date.')
    expect(() => editTask(d, 'a', { myDay: 'today' }, T1)).toThrow('Choose a real date for the due date.')
    expect(editTask(d, 'a', { remind: '2027-03-04T09:05' }, T1).tasks[0].remind).toBe('2027-03-04T09:05')
    for (const bad of ['2027-03-04 09:05', '2027-03-04T24:00', '2027-03-04T09:60', '2027-02-30T09:00', '2027-03-04T9:05'])
      expect(() => editTask(d, 'a', { remind: bad }, T1)).toThrow('Choose a real date and time for the reminder.')
    expect(editTask(d, 'a', { remind: null }, T1).tasks[0].remind).toBeNull()
    expect(() => editTask(d, 'a', { notes: 'x'.repeat(MAX_NOTES + 1) }, T1)).toThrow('Notes can be at most 5,000 characters.')
  })
  it('complete', () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    const r = completeTask(d, 'a', 'unused', T1)
    expect(r.tasks).toHaveLength(1)
    expect(r.tasks[0]).toMatchObject({ done: true, completedAt: T1.toISOString(), updatedAt: T1.toISOString() })
    expect(completeTask(r, 'a', 'unused', T1).tasks[0]).toMatchObject({ done: false, completedAt: null })
    expect(completeTask(d, 'zzz', 'x', T1)).toBe(d)
  })
  it('complete-repeat', () => {
    const steps = [{ id: 's1', title: 'Step', done: true }]
    const d = sampleData([sampleTask('a', 'tasks', { repeat: 'weekly', due: '2027-03-01', remind: '2027-03-01T08:00', steps, myDay: '2027-03-02' })])
    const r = completeTask(d, 'a', 'b', T1)
    expect(r.tasks[0].done).toBe(true)
    expect(r.tasks[1]).toEqual({
      ...d.tasks[0], id: 'b', done: false, completedAt: null, myDay: null, steps: [{ id: 's1', title: 'Step', done: false }],
      due: '2027-03-08', remind: '2027-03-08T08:00', createdAt: T1.toISOString(), updatedAt: T1.toISOString(),
    })
    const noDue = sampleData([sampleTask('a', 'tasks', { repeat: 'daily' })])
    expect(completeTask(noDue, 'a', 'b', new Date(2027, 2, 2, 12)).tasks[1].due).toBe('2027-03-03')
    const undo = completeTask(r, 'a', 'c', T1)
    expect(undo.tasks).toHaveLength(2)
  })
  it('delete-task', () => {
    const r = deleteTask(sampleData([sampleTask('a', 'tasks')]), 'a', T1)
    expect(r.tasks[0]).toMatchObject({ deleted: true, updatedAt: T1.toISOString() })
  })
  it('never-mutates', () => {
    const d = sampleData([sampleTask('a', 'tasks', { repeat: 'daily' })])
    const copy = structuredClone(d)
    addTask(d, 'tasks', 'x', 'n', T1)
    editTask(d, 'a', { title: 'y' }, T1)
    completeTask(d, 'a', 'b', T1)
    deleteTask(d, 'a', T1)
    expect(d).toEqual(copy)
    expect(T0).toBeInstanceOf(Date)
  })
  it('complete-repeat local day', () => {
    // 01:00 local time on 2 March: in a time zone east of London the UTC date is still 1 March.
    const early = new Date(2027, 2, 2, 1, 0, 0)
    const d = sampleData()
    d.tasks = [sampleTask('w', 'shop', { repeat: 'weekly', due: null })]
    expect(completeTask(d, 'w', 'next', early).tasks.find((x) => x.id === 'next')?.due).toBe('2027-03-09')
  })
  it('move', () => {
    const d = sampleData([
      sampleTask('a', 'tasks'), sampleTask('b', 'tasks'), sampleTask('x', 'shop'), sampleTask('c', 'tasks'),
      sampleTask('d', 'tasks', { done: true }),
    ])
    const r = moveTask(d, 'c', 'up', T1)
    expect(r.tasks.map((t: Task) => t.id)).toEqual(['a', 'b', 'x', 'c', 'd'])
    expect(r.tasks.map((t: Task) => t.rank)).toEqual([1, 3, undefined, 2, undefined])
    expect(r.tasks.map((t: Task) => t.updatedAt === T1.toISOString())).toEqual([true, true, false, true, false])
    const T2 = new Date(Date.UTC(2027, 5, 1, 8, 0))
    const s = moveTask(r, 'a', 'down', T2)
    expect(s.tasks.map((t: Task) => t.rank)).toEqual([2, 3, undefined, 1, undefined])
    expect(s.tasks.map((t: Task) => t.updatedAt === T2.toISOString())).toEqual([true, false, false, true, false])
    expect(moveTask(s, 'c', 'up', T1)).toBe(s)
    expect(moveTask(s, 'b', 'down', T1)).toBe(s)
    expect(moveTask(s, 'd', 'up', T1)).toBe(s)
    expect(moveTask(s, 'gone', 'up', T1)).toBe(s)
  })
  it('done-when', () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    const r = editTask(d, 'a', { doneWhen: '  npm test passes ' }, T1)
    expect(r.tasks[0].doneWhen).toBe('npm test passes')
    const cleared = editTask(r, 'a', { doneWhen: '  ' }, T1)
    expect('doneWhen' in cleared.tasks[0]).toBe(false)
    expect(MAX_DONE_WHEN).toBe(500)
    expect(() => editTask(d, 'a', { doneWhen: 'x'.repeat(501) }, T1)).toThrow('Keep "Done when" under 500 characters.')
  })
  it('estimates', () => {
    const d = sampleData([sampleTask('a', 'tasks')])
    const r = editTask(d, 'a', { estimate: 'M', tokenEstimate: '200k', tokensActual: 180000 }, T1)
    expect(r.tasks[0]).toMatchObject({ estimate: 'M', tokenEstimate: 200000, tokensActual: 180000 })
    const cleared = editTask(r, 'a', { estimate: null, tokenEstimate: '', tokensActual: null }, T1)
    expect(['estimate', 'tokenEstimate', 'tokensActual'].some((k) => k in cleared.tasks[0])).toBe(false)
    expect(editTask(r, 'a', { title: 'Kept' }, T1).tasks[0].estimate).toBe('M')
    expect(() => editTask(d, 'a', { estimate: 'X' as never }, T1)).toThrow('Choose a size of H, M or L.')
    expect(() => editTask(d, 'a', { tokenEstimate: 'lots' }, T1)).toThrow('Write tokens as a number, such as 200k or 1.5M.')
    expect(() => editTask(d, 'a', { tokensActual: -1 }, T1)).toThrow('Write tokens as a number, such as 200k or 1.5M.')
    expect(() => editTask(d, 'a', { tokensActual: 1.5 }, T1)).toThrow('Write tokens as a number, such as 200k or 1.5M.')
  })
  it('custom-repeat', () => {
    const rule = { every: 2, unit: 'weeks' as const, days: [1, 3, 5] }
    const d = editTask(sampleData([sampleTask('a', 'tasks', { due: '2027-03-05', remind: '2027-03-05T08:00' })]), 'a', { repeat: 'custom', repeatRule: rule }, T1)
    expect(d.tasks[0].repeatRule).toEqual(rule)
    const next = completeTask(d, 'a', 'b', T1).tasks[1]
    expect([next.due, next.remind, next.repeat, next.repeatRule]).toEqual(['2027-03-15', '2027-03-15T08:00', 'custom', rule])
    expect('repeatRule' in editTask(d, 'a', { repeat: 'weekly' }, T1).tasks[0]).toBe(false)
    const message = 'Choose how often the task repeats: a number from 1 to 99.'
    expect(() => editTask(d, 'a', { repeat: 'custom', repeatRule: { ...rule, every: 0 } }, T1)).toThrow(message)
    expect(() => editTask(d, 'a', { repeat: 'custom' }, T1)).toThrow(message)
  })
  it('spec-cards-branch: spec cards are kept one name per line, the branch trimmed, and blank ones are removed', () => {
    // "Planner: link a task's spec cards and branch"
    const d = sampleData([sampleTask('a', 'tasks')])
    const r = editTask(d, 'a', { specCards: '  planner-paste \n\n styles.md ', branch: ' paste-steps ' }, T1)
    expect(r.tasks[0]).toMatchObject({ specCards: 'planner-paste\nstyles.md', branch: 'paste-steps', updatedAt: T1.toISOString() })
    const cleared = editTask(r, 'a', { specCards: ' \n ', branch: '  ' }, T1)
    expect('specCards' in cleared.tasks[0]).toBe(false)
    expect('branch' in cleared.tasks[0]).toBe(false)
    expect(() => editTask(d, 'a', { branch: 'b'.repeat(201) }, T1)).toThrow('Keep "Branch" under 200 characters.')
    expect(() => editTask(d, 'a', { specCards: 'c'.repeat(2001) }, T1)).toThrow('Keep "Spec cards" under 2,000 characters.')
  })
  it("layout: a task keeps a layout of its own until null takes it back to its list's; a layout not there is refused", () => {
    // "Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."
    const d = sampleData([sampleTask('a', 'shop')])
    d.settings = { ...d.settings, layouts: [{ id: 'l', name: 'Buy', fields: ['due'] }] }
    const set = editTask(d, 'a', { layoutId: 'l' }, T1)
    expect([set.tasks[0].layoutId, set.tasks[0].updatedAt]).toEqual(['l', T1.toISOString()])
    expect('layoutId' in editTask(set, 'a', { layoutId: null }, T1).tasks[0]).toBe(false)
    expect(() => editTask(d, 'a', { layoutId: 'gone' }, T1)).toThrow(new PlannerError('That task layout no longer exists.'))
    const stale = sampleData([sampleTask('a', 'shop', { layoutId: 'gone' })])
    expect(editTask(stale, 'a', { layoutId: 'gone', notes: 'x' }, T1).tasks[0]).toMatchObject({ layoutId: 'gone', notes: 'x' })
  })
})
