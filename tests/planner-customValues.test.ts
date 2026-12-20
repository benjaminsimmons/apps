import { describe, expect, it } from 'vitest'
import { deleteField, mergeCustom } from '../src/planner/customFields.ts'
import { applyBulk } from '../src/planner/bulkApply.ts'
import { addTask, completeTask, editTask } from '../src/planner/tasks.ts'
import type { CustomField, PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask, T0, T1 } from './planner-fixtures.ts'

const at = T0.toISOString()
const FIELDS: CustomField[] = [
  { id: 'sup', name: 'Supplier', type: 'text', updatedAt: at },
  { id: 'cost', name: 'Cost', type: 'number', updatedAt: at },
  { id: 'paid', name: 'Paid on', type: 'date', updatedAt: at },
  { id: 'shop', name: 'Shop', type: 'choice', options: ['Acme', 'Bunnings'], updatedAt: at },
  { id: 'ok', name: 'Approved', type: 'check', updatedAt: at },
]
const withFields = (custom?: Record<string, string | number | boolean>): PlannerData => ({
  ...sampleData([sampleTask('a', 'tasks', custom === undefined ? {} : { custom })]), fields: FIELDS.map((f) => ({ ...f })),
})
const task = (d: PlannerData) => d.tasks[0]

describe('planner custom values on tasks', () => {
  it('save: only the fields named change; the rest, deleted fields too, keep their values', () => {
    const d = deleteField(withFields({ sup: 'Acme', cost: 5, ok: true }), 'sup', T0)
    const e = editTask(d, 'a', { custom: { cost: '7', ok: '' } }, T1)
    expect(task(e).custom).toEqual({ sup: 'Acme', cost: 7 })
    expect(task(e).updatedAt).toBe(T1.toISOString())
    expect(task(editTask(d, 'a', { title: 'New' }, T1)).custom).toEqual({ sup: 'Acme', cost: 5, ok: true })
    expect(task(editTask(d, 'a', { title: 'New', custom: undefined }, T1)).custom).toEqual({ sup: 'Acme', cost: 5, ok: true })
    expect(task(d).custom).toEqual({ sup: 'Acme', cost: 5, ok: true })
    expect('custom' in task(editTask(withFields({ cost: 5 }), 'a', { custom: { cost: null } }, T1))).toBe(false)
    expect(mergeCustom(undefined, { a: null })).toBeUndefined()
  })
  it('bulk-merge: a task merged into another gives it the values it does not have', () => {
    const d = withFields({ sup: 'Acme' })
    d.tasks.push(sampleTask('b', 'tasks', { custom: { sup: 'Coles', cost: 5 } }))
    expect(applyBulk(d, [{ kind: 'mergeTasks', tasks: ['b'], into: 'a' }], () => 'n', T1).tasks[0].custom).toEqual({ sup: 'Acme', cost: 5 })
  })
  it('new-task: a task can be added with values', () => {
    const d = addTask(withFields(), 'tasks', 'B', 'b', T1, { custom: { cost: '3', sup: '' } })
    expect(d.tasks[1].custom).toEqual({ cost: 3 })
  })
  it('repeat: the next copy of a repeating task keeps its values', () => {
    const d = withFields({ sup: 'Acme', cost: 5 })
    d.tasks[0] = { ...d.tasks[0], repeat: 'daily', due: '2027-03-01' }
    const e = completeTask(d, 'a', 'b', T1)
    expect(e.tasks[1]).toMatchObject({ id: 'b', done: false, custom: { sup: 'Acme', cost: 5 } })
  })
})
