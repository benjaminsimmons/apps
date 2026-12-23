import { describe, expect, it } from 'vitest'
import { taskForPrompt } from '../src/planner/bulkTaskPrompt.ts'
import type { PlannerData } from '../src/planner/types.ts'
import { T1, sampleData, sampleTask } from './planner-fixtures.ts'

const at = T1.toISOString()
const data = (): PlannerData => {
  const d = sampleData([
    sampleTask('m', 'shop', { title: 'Milk', notes: 'Full cream', steps: [{ id: 's1', title: 'Check fridge', done: true }], custom: { f1: 'Aldi', fa: 'Planner attachments/Milk (m)' } }),
    sampleTask('w', 'tasks', { title: 'Water plants', repeat: 'weekly', due: '2027-03-04' }),
  ])
  d.fields = [
    { id: 'f1', name: 'Shop', type: 'choice', options: ['Aldi', 'Coles'], updatedAt: at },
    { id: 'fa', name: 'Files', type: 'attachment', updatedAt: at },
  ]
  return d
}

describe('planner bulkTaskPrompt', () => {
  it('prompt: a task with every field it has; fields it does not have are left out', () => {
    const d = data()
    d.tasks[0] = { ...d.tasks[0], doneWhen: 'Cold', waiting: 'plan', priority: 'low', focusId: 'p1', estimate: 'L', remind: '2027-03-04T08:00', tokenEstimate: 5, tokensActual: 7 }
    expect(taskForPrompt(d.tasks[0], d)).toEqual({
      id: 'm', list: 'shop', title: 'Milk', done: false, due: null, starred: false, completed: null,
      notes: 'Full cream', steps: [{ title: 'Check fridge', done: true }], doneWhen: 'Cold', waiting: 'plan', priority: 'low', focus: 'p1', size: 'L',
      remind: '2027-03-04T08:00', tokenEstimate: 5, tokensActual: 7, custom: { f1: 'Aldi' },
    })
    expect(taskForPrompt(d.tasks[1], d)).toEqual({ id: 'w', list: 'tasks', title: 'Water plants', done: false, due: '2027-03-04', starred: false, completed: null, repeat: 'weekly' })
    const done = { ...d.tasks[1], done: true, completedAt: '2027-03-01T22:15:00.000Z' }
    expect(taskForPrompt(done, d)).toMatchObject({ done: true, completed: '2027-03-01' })
  })
  it('waiting ("Planner: bulk set Waiting for you from search results"): what waits is sent, and left out when nothing does', () => {
    const d = data()
    expect(taskForPrompt({ ...d.tasks[1], waiting: 'build' }, d).waiting).toBe('build')
    expect('waiting' in taskForPrompt(d.tasks[1], d)).toBe(false)
  })
  it('custom: an attachment folder is never sent, and custom is left out when nothing is left', () => {
    const d = data()
    expect(taskForPrompt(d.tasks[0], d).custom).toEqual({ f1: 'Aldi' })
    const onlyFolder = { ...d.tasks[0], custom: { fa: 'Planner attachments/Milk (m)' } }
    expect('custom' in taskForPrompt(onlyFolder, d)).toBe(false)
  })
  it('never-mutates', () => {
    const d = data()
    const copy = JSON.stringify(d)
    taskForPrompt(d.tasks[0], d)
    expect(JSON.stringify(d)).toBe(copy)
  })
})
