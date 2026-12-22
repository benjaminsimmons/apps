import { describe, expect, it } from 'vitest'
import { rowFacts } from '../src/planner/rowFacts.ts'
import { sampleData, sampleTask, T0 } from './planner-fixtures.ts'

const today = '2027-03-05'
const start = () => {
  const d = sampleData()
  d.fields = [{ id: 'ok', name: 'Approved', type: 'check', updatedAt: T0.toISOString() }, { id: 'sup', name: 'Supplier', type: 'text', updatedAt: T0.toISOString() }]
  d.settings = { ...d.settings, layouts: [{ id: 'l', name: 'Buying', fields: ['custom:sup', 'due', 'notes', 'custom:ok', 'steps', 'repeat'] }] }
  return d
}

describe('planner row facts', () => {
  it('order: the fields of the layout the task has a value for, in its order, with their names', () => {
    const t = sampleTask('a', 'shop', { due: '2027-03-06', notes: 'Ask for the trade price\nand the delivery date', custom: { sup: 'Acme', ok: true } })
    expect(rowFacts(start(), t, 'l', today).map((f) => [f.label, f.text])).toEqual([
      ['Supplier', 'Acme'], ['Due date', 'Tomorrow'], ['Notes', 'Ask for the trade price'], ['Approved', 'yes'],
    ])
  })
  it('overdue: a due date that has passed is marked, but not on a done task', () => {
    const late = sampleTask('a', 'shop', { due: '2027-03-01' })
    expect(rowFacts(start(), late, 'l', today)[0].overdue).toBe(true)
    expect(rowFacts(start(), { ...late, done: true }, 'l', today)[0].overdue).toBe(false)
  })
  it('notes: long notes are cut short with an ellipsis', () => {
    const t = sampleTask('a', 'shop', { notes: 'x'.repeat(80) })
    const text = rowFacts(start(), t, 'l', today)[0].text
    expect([text.length, text.endsWith('…')]).toEqual([60, true])
  })
})
