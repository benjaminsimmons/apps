import { describe, expect, it } from 'vitest'
import { applyTaskFields, describeTaskFields, readTaskFields } from '../src/planner/bulkTaskFields.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { T1, sampleData, sampleTask } from './planner-fixtures.ts'

const at = T1.toISOString()
const data = (): PlannerData => {
  const d = sampleData([
    sampleTask('m', 'shop', { title: 'Milk', notes: 'Full cream', steps: [{ id: 's1', title: 'Check fridge', done: true }], custom: { f1: 'Aldi', fa: 'Planner attachments/Milk (m)' } }),
    sampleTask('w', 'tasks', { title: 'Water plants', repeat: 'weekly', due: '2027-03-04' }),
  ])
  d.plans = [
    { id: 'p1', name: 'March', goal: 'Get organised', start: '2027-03-01', end: '2027-03-14', finished: false, updatedAt: at },
    { id: 'p0', name: 'Gone plan', goal: '', start: '2027-01-01', end: '2027-01-14', finished: false, updatedAt: at, deleted: true },
  ]
  d.fields = [
    { id: 'f1', name: 'Shop', type: 'choice', options: ['Aldi', 'Coles'], updatedAt: at },
    { id: 'f2', name: 'Cost', type: 'number', updatedAt: at },
    { id: 'fa', name: 'Files', type: 'attachment', updatedAt: at },
    { id: 'fd', name: 'Old field', type: 'text', updatedAt: at, deleted: true },
  ]
  return d
}
const read = (obj: Record<string, unknown>, id = 'm') => { const d = data(); return readTaskFields(obj, d, d.tasks.find((t) => t.id === id)!) }

describe('planner bulkTaskFields', () => {
  it('read: every task field is read, and only its own fields are kept', () => {
    expect(read({
      title: ' Oat milk ', due: '2027-03-05', important: true, done: true, notes: 'Two litres', doneWhen: 'In the fridge', priority: 'high',
      focus: 'p1', size: 'M', remind: '2027-03-05T09:30', repeat: 'weekly', tokenEstimate: 200000, tokensActual: 0,
      custom: { f1: 'Coles', f2: 4.5 }, extra: 1,
    })).toEqual({
      title: 'Oat milk', due: '2027-03-05', important: true, done: true, notes: 'Two litres', doneWhen: 'In the fridge', priority: 'high',
      focus: 'p1', size: 'M', remind: '2027-03-05T09:30', repeat: 'weekly', tokenEstimate: 200000, tokensActual: 0, custom: { f1: 'Coles', f2: 4.5 },
    })
    // Clearing: null, or '' for text and priority.
    expect(read({ due: null, notes: '', doneWhen: '', priority: '', focus: null, size: null, remind: null, repeat: 'none', tokenEstimate: null, custom: { f1: null } }))
      .toEqual({ due: null, notes: '', doneWhen: '', priority: '', focus: null, size: null, remind: null, repeat: 'none', tokenEstimate: null, custom: { f1: null } })
  })
  it('read-invalid: a field that does not fit is dropped, and the rest are kept', () => {
    expect(read({ title: 'Oat milk', due: '2027-02-31', priority: 'urgent', focus: 'p0', size: 'XL', remind: '2027-03-05 9am', repeat: 'custom',
      tokenEstimate: -5, tokensActual: 1.5, important: 'yes', done: 1, notes: 'n'.repeat(5001), doneWhen: 'd'.repeat(501),
      custom: { f1: 'Woolworths', f2: 'cheap', fa: 'My folder', fd: 'x', nope: 'y' } })).toEqual({ title: 'Oat milk' })
    expect(read({ title: '  ' })).toBeNull()
    expect(read({})).toBeNull()
    expect(read({ custom: 'Aldi' })).toBeNull()
  })
  it('read-done: done is kept only when it changes the task', () => {
    expect(read({ done: false })).toBeNull()
    expect(read({ done: true })).toEqual({ done: true })
  })
  it('describe', () => {
    const d = data()
    expect(describeTaskFields({ title: 'Oat milk', due: null, important: true, done: true, notes: 'Two litres of the full cream one, from the shop on the corner please', doneWhen: 'In the fridge',
      priority: 'high', focus: 'p1', size: 'M', remind: '2027-03-05T09:30', repeat: 'weekly', tokenEstimate: 200000, tokensActual: 1200, custom: { f1: 'Coles', f2: null } }, d)).toEqual([
      'rename it "Oat milk"', 'no due date', 'star it', 'mark it done', 'notes "Two litres of the full cream one, from the shop on the corn…"', '"Done when" "In the fridge"',
      'priority high', 'put it in the Focus plan "March"', 'size M', 'remind at 2027-03-05 09:30', 'repeat it weekly', 'token estimate 200000', 'tokens used 1200',
      '"Shop" "Coles"', 'clear "Cost"',
    ])
    expect(describeTaskFields({ due: '2027-03-05', important: false, done: false, notes: '', doneWhen: '', priority: '', focus: null, size: null, remind: null, repeat: 'none', tokenEstimate: null, tokensActual: null }, d)).toEqual([
      'due 2027-03-05', 'unstar it', 'mark it not done', 'clear its notes', 'clear "Done when"', 'no priority', 'take it out of its Focus plan', 'no size', 'no reminder', 'stop it repeating', 'no token estimate', 'no tokens used',
    ])
  })
  it('apply: the fields are set, and done uses Planner\'s own completing, so a repeating task comes back', () => {
    let n = 0
    const after = applyTaskFields(data(), 'w', { notes: 'Back garden', focus: 'p1', size: 'L', custom: { f2: 3 }, done: true }, () => `n${++n}`, T1)
    const done = after.tasks.find((t) => t.id === 'w')!
    expect(done).toMatchObject({ notes: 'Back garden', focusId: 'p1', estimate: 'L', custom: { f2: 3 }, done: true })
    const next = after.tasks.find((t) => t.id === 'n1')!
    expect(next).toMatchObject({ title: 'Water plants', done: false, due: '2027-03-11', notes: 'Back garden' })
    const reopened = applyTaskFields(after, 'w', { done: false }, () => 'x', T1)
    expect(reopened.tasks.find((t) => t.id === 'w')?.done).toBe(false)
    // Custom values not named stay.
    expect(applyTaskFields(data(), 'm', { custom: { f2: 2 } }, () => 'x', T1).tasks[0].custom).toEqual({ f1: 'Aldi', fa: 'Planner attachments/Milk (m)', f2: 2 })
  })
  it('waiting ("Planner: bulk set Waiting for you from search results"): Waiting for you is read, put in words and set, and null clears it', () => {
    const d = data()
    expect(read({ waiting: 'plan' })).toEqual({ waiting: 'plan' })
    expect(read({ waiting: 'build' })).toEqual({ waiting: 'build' })
    expect(read({ waiting: null })).toEqual({ waiting: null })
    expect(read({ waiting: 'review', title: 'Oat milk' })).toEqual({ title: 'Oat milk' })
    expect(read({ waiting: true })).toBeNull()
    expect(describeTaskFields(read({ waiting: 'plan' })!, d)).toEqual(['"Waiting for you" "Plan to approve"'])
    expect(describeTaskFields(read({ waiting: 'build' })!, d)).toEqual(['"Waiting for you" "Build to check"'])
    expect(describeTaskFields(read({ waiting: null })!, d)).toEqual(['clear "Waiting for you"'])
    // It comes straight after "Done when".
    expect(describeTaskFields(read({ priority: 'low', waiting: 'plan', doneWhen: 'Cold' })!, d)).toEqual(['"Done when" "Cold"', '"Waiting for you" "Plan to approve"', 'priority low'])
    const set = applyTaskFields(d, 'm', read({ waiting: 'build' })!, () => 'x', T1)
    expect(set.tasks.find((t) => t.id === 'm')?.waiting).toBe('build')
    const cleared = applyTaskFields(set, 'm', read({ waiting: null })!, () => 'x', T1)
    expect(cleared.tasks.find((t) => t.id === 'm')?.waiting).toBeUndefined()
    expect(d.tasks.find((t) => t.id === 'm')?.waiting).toBeUndefined()
  })
})
