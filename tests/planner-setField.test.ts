import { describe, expect, it } from 'vitest'
import { setChange, setFields, type SetField } from '../src/planner/setField.ts'
import type { CustomField, FocusPlan } from '../src/planner/types.ts'
import { T0 } from './planner-fixtures.ts'

// "Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks".
const at = T0.toISOString()
const plan: FocusPlan = { id: 'p', name: 'Pantry', goal: '', start: '2027-01-01', end: '2027-04-01', finished: false, updatedAt: at }
const custom: CustomField[] = [
  { id: 'sup', name: 'Supplier', type: 'choice', options: ['Acme', 'Bunnings'], updatedAt: at },
  { id: 'cost', name: 'Cost', type: 'number', updatedAt: at },
  { id: 'paid', name: 'Paid', type: 'check', updatedAt: at },
  { id: 'files', name: 'Files', type: 'attachment', updatedAt: at },
  { id: 'web', name: 'Web page', type: 'link', updatedAt: at },
  { id: 'when', name: 'Ordered', type: 'date', updatedAt: at },
  { id: 'memo', name: 'Memo', type: 'text', updatedAt: at },
]
const field = (fields: SetField[], label: string): SetField => {
  const found = fields.find((f) => f.label === label)
  if (found === undefined) throw new Error('No field ' + label)
  return found
}

describe('planner setField', () => {
  it('built-in: Due date, Starred and Waiting for you are always offered', () => {
    const fields = setFields(undefined, [])
    expect(fields.map((f) => [f.key, f.label, f.kind])).toEqual([['due', 'Due date', 'date'], ['important', 'Starred', 'choice'], ['waiting', 'Waiting for you', 'choice']])
    expect(field(fields, 'Starred').options).toEqual([{ value: 'yes', label: 'Starred' }, { value: 'no', label: 'Not starred' }])
    expect(field(fields, 'Waiting for you').options).toEqual([{ value: 'plan', label: 'Plan to approve' }, { value: 'build', label: 'Build to check' }, { value: '', label: 'Nothing' }])
  })
  it('extras: with plans given, Priority, Focus plan and Size follow; Focus plan only when there is a plan', () => {
    const fields = setFields([plan], [])
    expect(fields.map((f) => f.label)).toEqual(['Due date', 'Starred', 'Waiting for you', 'Priority', 'Focus plan', 'Size'])
    expect(field(fields, 'Priority').options).toEqual([{ value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' }, { value: '', label: 'No priority' }])
    expect(field(fields, 'Focus plan')).toEqual({ key: 'focus', label: 'Focus plan', kind: 'choice', options: [{ value: 'p', label: 'Pantry' }, { value: '', label: 'No Focus plan' }] })
    expect(field(fields, 'Size').options).toEqual([{ value: 'H', label: 'H: more than four hours' }, { value: 'M', label: 'M: one to four hours' }, { value: 'L', label: 'L: under an hour' }, { value: '', label: 'No size' }])
    expect(setFields([], []).map((f) => f.label)).toEqual(['Due date', 'Starred', 'Waiting for you', 'Priority', 'Size'])
  })
  it('custom: each custom field follows, in the order given, as a drop-down, date or text box by its type; attachments are left out', () => {
    expect(setFields(undefined, custom).slice(3)).toEqual([
      { key: 'custom:sup', label: 'Supplier', kind: 'choice', options: [{ value: 'Acme', label: 'Acme' }, { value: 'Bunnings', label: 'Bunnings' }, { value: '', label: 'Clear it' }] },
      { key: 'custom:cost', label: 'Cost', kind: 'number' },
      { key: 'custom:paid', label: 'Paid', kind: 'choice', options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }] },
      { key: 'custom:web', label: 'Web page', kind: 'text' },
      { key: 'custom:when', label: 'Ordered', kind: 'date' },
      { key: 'custom:memo', label: 'Memo', kind: 'text' },
    ])
  })
  it('change-built-in: a due date, or none for a blank box; starred or not; what waits, or nothing', () => {
    const fields = setFields(undefined, [])
    expect(setChange(field(fields, 'Due date'), '2027-03-09')).toEqual({ due: '2027-03-09' })
    expect(setChange(field(fields, 'Due date'), '  ')).toEqual({ due: null })
    expect(setChange(field(fields, 'Starred'), 'yes')).toEqual({ important: true })
    expect(setChange(field(fields, 'Starred'), 'no')).toEqual({ important: false })
    expect(setChange(field(fields, 'Waiting for you'), 'build')).toEqual({ waiting: 'build' })
    expect(setChange(field(fields, 'Waiting for you'), '')).toEqual({ waiting: null })
  })
  it('change-extras: a priority or none, a Focus plan or none, a size or none', () => {
    const fields = setFields([plan], [])
    expect(setChange(field(fields, 'Priority'), 'low')).toEqual({ priority: 'low' })
    expect(setChange(field(fields, 'Priority'), '')).toEqual({ priority: '' })
    expect(setChange(field(fields, 'Focus plan'), 'p')).toEqual({ focusId: 'p' })
    expect(setChange(field(fields, 'Focus plan'), '')).toEqual({ focusId: null })
    expect(setChange(field(fields, 'Size'), 'M')).toEqual({ estimate: 'M' })
    expect(setChange(field(fields, 'Size'), '')).toEqual({ estimate: null })
  })
  it('change-custom: the trimmed text under the field id, or null for a blank one', () => {
    const fields = setFields(undefined, custom)
    expect(setChange(field(fields, 'Supplier'), 'Acme')).toEqual({ custom: { sup: 'Acme' } })
    expect(setChange(field(fields, 'Supplier'), '')).toEqual({ custom: { sup: null } })
    expect(setChange(field(fields, 'Cost'), ' 12.50 ')).toEqual({ custom: { cost: '12.50' } })
    expect(setChange(field(fields, 'Paid'), 'no')).toEqual({ custom: { paid: 'no' } })
  })
  it('change-unknown: a field Set field does not know changes nothing', () => {
    expect(setChange({ key: 'title', label: 'Title', kind: 'text' }, 'Milk')).toEqual({})
  })
})
