import { describe, expect, it } from 'vitest'
import { applyPaste, parsePaste, readDate } from '../src/planner/paste.ts'
import { T1, sampleData } from './planner-fixtures.ts'

const row = (title: string, extra: object = {}) => ({ title, list: 'Tasks', due: null, notes: '', important: false, done: false, steps: [], ...extra })

describe('planner paste', () => {
  it('read-date', () => {
    expect(readDate(' 2027-03-04 ')).toBe('2027-03-04')
    expect(readDate('4/3/2027')).toBe('2027-03-04')
    expect(readDate('14/03/2027')).toBe('2027-03-14')
    for (const bad of ['', '31/02/2027', 'March 4', '2027-02-30']) expect(readDate(bad)).toBeNull()
  })
  it('lines-mode', () => {
    const p = parsePaste('\n- Buy milk\n  * [x] Pay rent\n\n• [ ] Call Sam\nWater plants\n', 'Tasks')
    expect(p.rows).toEqual([row('Buy milk'), row('Pay rent', { done: true }), row('Call Sam'), row('Water plants')])
    expect(p.problems).toEqual([])
  })
  it('csv-mode', () => {
    const p = parsePaste('Title,List,Due,Notes\nBuy milk,Shopping,2027-03-04,"2L, full cream"\n,Shopping,,\nCall Sam,,,', 'Tasks')
    expect(p.rows).toEqual([
      row('Buy milk', { list: 'Shopping', due: '2027-03-04', notes: '2L, full cream' }),
      row('Call Sam'),
    ])
    expect(parsePaste(' title , done\nA,yes', 'Inbox').rows).toEqual([row('A', { list: 'Inbox', done: true })])
  })
  it('tab-rows', () => {
    const p = parsePaste('\nTitle\tList\tDue\tImportant\nBuy milk\tShopping\t2027-01-02\tyes\nCall Sam\t\t\t\n', 'Tasks')
    expect(p.rows).toEqual([
      row('Buy milk', { list: 'Shopping', due: '2027-01-02', important: true }),
      row('Call Sam'),
    ])
    expect(p.problems).toEqual([])
  })
  it('yes-values', () => {
    const p = parsePaste('Title,Important,Done\nA,Y,x\nB,TRUE,1\nC,no,\nD, yes ,0', 'Tasks')
    expect(p.rows.map((r: { important: boolean; done: boolean }) => [r.important, r.done])).toEqual([[true, true], [true, true], [false, false], [true, false]])
  })
  it('bad-date', () => {
    const p = parsePaste('Title,Due\nA,next week\nB,4/3/2027', 'Tasks')
    expect(p.rows[0].due).toBeNull()
    expect(p.rows[1].due).toBe('2027-03-04')
    expect(p.problems).toEqual(['Row 1: "next week" is not a date, so the task has no due date.'])
  })
  it('long-title', () => {
    const p = parsePaste('first\n' + 'x'.repeat(250), 'Tasks')
    expect(p.rows[1].title).toHaveLength(200)
    expect(p.problems).toEqual(['Row 2: the title was cut to 200 characters.'])
  })
  it('steps-column', () => {
    // The same form as the Steps column of the spreadsheet download, so a download pastes back in.
    const p = parsePaste('Title,Steps\nPack,"[x] Passport; [ ] Charger;; Snacks "\nCall Sam,', 'Tasks')
    expect(p.rows).toEqual([
      row('Pack', { steps: [{ title: 'Passport', done: true }, { title: 'Charger', done: false }, { title: 'Snacks', done: false }] }),
      row('Call Sam'),
    ])
    expect(p.problems).toEqual([])
    expect(parsePaste('Title\tSteps\nA\t[X] one;two', 'Tasks').rows[0].steps).toEqual([{ title: 'one', done: true }, { title: 'two', done: false }])
  })
  it('steps-limits', () => {
    const many = Array.from({ length: 52 }, (_, i) => `s${i + 1}`).join(';')
    const p = parsePaste(`Title,Steps\nA,"${many}"\nB,${'y'.repeat(210)}`, 'Tasks')
    expect(p.rows[0].steps).toHaveLength(50)
    expect(p.rows[1].steps[0].title).toHaveLength(200)
    expect(p.problems).toEqual(['Row 1: only the first 50 steps were kept.', 'Row 2: a step was cut to 200 characters.'])
  })
  it('apply-steps', () => {
    let n = 0
    const newId = () => `id${++n}`
    const d = applyPaste(sampleData(), [row('Pack', { steps: [{ title: 'Passport', done: true }, { title: 'Charger', done: false }] })], newId, T1)
    expect(d.tasks[0]).toMatchObject({ id: 'id1', title: 'Pack', steps: [{ id: 'id2', title: 'Passport', done: true }, { id: 'id3', title: 'Charger', done: false }] })
  })
  it('apply', () => {
    let n = 0
    const newId = () => `id${++n}`
    const d = applyPaste(sampleData(), [
      row('Buy milk', { list: 'shopping', due: '2027-03-04', notes: 'n', important: true }),
      row('Book flights', { list: 'Holiday', done: true }),
    ], newId, T1)
    expect(d.lists.map((l: { name: string }) => l.name)).toEqual(['Tasks', 'Shopping', 'Holiday'])
    expect(d.tasks[0]).toMatchObject({ id: 'id1', listId: 'shop', title: 'Buy milk', due: '2027-03-04', notes: 'n', important: true, done: false })
    expect(d.lists[2].id).toBe('id2')
    expect(d.tasks[1]).toMatchObject({ id: 'id3', listId: 'id2', title: 'Book flights', done: true, completedAt: T1.toISOString() })
  })
})
