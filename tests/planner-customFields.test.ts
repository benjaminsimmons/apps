import { describe, expect, it } from 'vitest'
import {
  FIELD_TYPES, addField, checkCustom, customKey, deleteField, editField, liveFields, optionsFor, orderFields, valueText,
} from '../src/planner/customFields.ts'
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

describe('planner custom fields', () => {
  it('types', () => {
    expect(FIELD_TYPES.map((t) => [t.type, t.label])).toEqual(
      [['text', 'Text'], ['number', 'Number'], ['date', 'Date'], ['choice', 'Drop-down'], ['check', 'Check box'], ['link', 'Link'], ['attachment', 'Attachments']])
    expect(customKey('sup')).toBe('custom:sup')
  })
  it('add-field: a field gets its name, type and change time, after the fields already there', () => {
    const d = addField(sampleData(), '  Supplier ', 'text', [], 'n1', T1)
    expect(d.fields).toEqual([{ id: 'n1', name: 'Supplier', type: 'text', updatedAt: T1.toISOString() }])
    const e = addField(d, 'Shop', 'choice', [' Acme ', '', 'Bunnings', 'Acme'], 'n2', T1)
    expect(e.fields?.[1]).toEqual({ id: 'n2', name: 'Shop', type: 'choice', options: ['Acme', 'Bunnings'], updatedAt: T1.toISOString() })
    expect(liveFields(addField(orderFields(e, ['n2', 'n1'], T1), 'Cost', 'number', [], 'n3', T1)).map((f) => f.id)).toEqual(['n2', 'n1', 'n3'])
  })
  it('names: a name is needed, and cannot be one already used by a field or by Planner', () => {
    const d = withFields()
    expect(() => addField(d, ' ', 'text', [], 'x', T1)).toThrow('Give the field a name.')
    expect(() => addField(d, 'supplier', 'text', [], 'x', T1)).toThrow('You already have a field called "Supplier".')
    expect(() => addField(d, 'due date', 'date', [], 'x', T1)).toThrow('You already have a field called "Due date".')
    expect(() => addField(d, 'Due', 'date', [], 'x', T1)).toThrow('You already have a field called "Due".')
    expect(() => addField(d, 'title', 'text', [], 'x', T1)).toThrow('You already have a field called "Title".')
    expect(() => editField(d, 'cost', { name: 'Supplier' }, T1)).toThrow('You already have a field called "Supplier".')
    expect(addField(deleteField(d, 'sup', T1), 'Supplier', 'text', [], 'x', T1).fields?.length).toBe(6)
  })
  it('options: a drop-down needs at least one', () => {
    expect(() => addField(sampleData(), 'Shop', 'choice', [' '], 'x', T1)).toThrow('Give the drop-down at least one option.')
    expect(() => editField(withFields(), 'shop', { options: [] }, T1)).toThrow('Give the drop-down at least one option.')
    expect(() => addField(sampleData(), 'Shop', 'choice', ['x'.repeat(101)], 'x', T1)).toThrow('Options can be at most 100 characters.')
    expect(() => addField(sampleData(), 'Shop', 'choice', Array.from({ length: 201 }, (_, i) => String(i)), 'x', T1)).toThrow('A drop-down can have at most 200 options.')
  })
  it('edit-field: changes the name and options, never the type, and only that field gets a new time', () => {
    const d = withFields()
    const e = editField(d, 'shop', { name: 'Store', options: ['Acme', 'Coles'] }, T1)
    expect(e.fields?.[3]).toEqual({ id: 'shop', name: 'Store', type: 'choice', options: ['Acme', 'Coles'], updatedAt: T1.toISOString() })
    expect(e.fields?.[0]).toBe(d.fields?.[0])
    expect(editField(d, 'sup', { options: ['x'] }, T1).fields?.[0].options).toBeUndefined()
    expect(editField(d, 'nope', { name: 'X' }, T1)).toBe(d)
    expect(d.fields?.[3].name).toBe('Shop')
  })
  it('delete-field: hides the field and keeps it, and every value, in the file', () => {
    const d = withFields({ sup: 'Acme' })
    const e = deleteField(d, 'sup', T1)
    expect(liveFields(e).map((f) => f.id)).toEqual(['cost', 'paid', 'shop', 'ok'])
    expect(e.fields?.[0]).toMatchObject({ id: 'sup', deleted: true, updatedAt: T1.toISOString() })
    expect(task(e).custom).toEqual({ sup: 'Acme' })
    expect(deleteField(d, 'nope', T1)).toBe(d)
  })
  it('order-fields: the new order is kept, and only moved fields get a new time', () => {
    const d = orderFields(withFields(), ['sup', 'cost', 'paid', 'shop', 'ok'], T0)
    const e = orderFields(d, ['sup', 'paid', 'cost', 'shop', 'ok'], T1)
    expect(liveFields(e).map((f) => f.id)).toEqual(['sup', 'paid', 'cost', 'shop', 'ok'])
    expect(e.fields?.filter((f) => f.updatedAt === T1.toISOString()).map((f) => f.id)).toEqual(['cost', 'paid'])
  })
  it('unknown-type: a field of a type from a later version is kept but not shown', () => {
    const d = withFields()
    d.fields?.push({ id: 'later', name: 'Files', type: 'signature' as never, updatedAt: at })
    expect(liveFields(d).map((f) => f.id)).toEqual(['sup', 'cost', 'paid', 'shop', 'ok'])
    expect(editField(d, 'sup', { name: 'Maker' }, T1).fields?.[5]).toBe(d.fields?.[5])
  })
  it('values: text typed for each type is read as that type', () => {
    const d = withFields()
    expect(checkCustom(d, undefined, { sup: ' Acme ', cost: '1,234.50', paid: '2027-03-04', shop: 'Acme', ok: 'yes' }))
      .toEqual({ sup: 'Acme', cost: 1234.5, paid: '2027-03-04', shop: 'Acme', ok: true })
    expect(checkCustom(d, undefined, { cost: -2.5, ok: true })).toEqual({ cost: -2.5, ok: true })
    expect(checkCustom(d, undefined, { cost: '0' })).toEqual({ cost: 0 })
    expect(checkCustom(d, undefined, { sup: ' ', cost: '', paid: '', shop: '', ok: '' })).toEqual({ sup: null, cost: null, paid: null, shop: null, ok: null })
    expect(checkCustom(d, undefined, { ok: false, sup: null })).toEqual({ ok: null, sup: null })
  })
  it('wrong-values: each is refused and named', () => {
    const d = withFields()
    for (const bad of ['ten', '1,23', '1e999', 'Infinity', '0x10'])
      expect(() => checkCustom(d, undefined, { cost: bad })).toThrow('Cost: write a number, such as 12.50.')
    expect(() => checkCustom(d, undefined, { cost: '12345678901234567890' })).toThrow('Cost: that number is too long to keep exactly. Use a Text field for it.')
    expect(() => checkCustom(d, undefined, { paid: '2027-02-30' })).toThrow('Paid on: choose a real date.')
    expect(() => checkCustom(d, undefined, { shop: 'Coles' })).toThrow('Shop: choose one of its options.')
    expect(() => checkCustom(d, undefined, { sup: 'x'.repeat(501) })).toThrow('Supplier: use at most 500 characters.')
    expect(() => checkCustom(d, undefined, { ok: 'maybe' })).toThrow('Approved: use yes or no.')
    expect(checkCustom(d, undefined, { ok: 'no' })).toEqual({ ok: null })
    expect(() => checkCustom(d, undefined, { nope: 'x' })).toThrow('That custom field no longer exists.')
  })
  it('removed-option: a value whose option was removed still shows and still saves', () => {
    const d = editField(withFields({ shop: 'Acme' }), 'shop', { options: ['Coles'] }, T1)
    const field = liveFields(d)[3]
    expect(optionsFor(field, 'Acme')).toEqual(['Acme', 'Coles'])
    expect(optionsFor(field, undefined)).toEqual(['Coles'])
    expect(checkCustom(d, task(d).custom, { shop: 'Acme' })).toEqual({ shop: 'Acme' })
    expect(() => checkCustom(d, undefined, { shop: 'Acme' })).toThrow('Shop: choose one of its options.')
  })
  it('deleted-while-open: a value typed while the field was deleted elsewhere is kept, not refused', () => {
    expect(checkCustom(deleteField(withFields(), 'sup', T1), undefined, { sup: 'Acme' })).toEqual({ sup: 'Acme' })
  })
  it('text: how a value reads in the spreadsheet and the boxes', () => {
    const text = (id: string, v: string | number | boolean | undefined) => valueText(FIELDS.find((f) => f.id === id)!, v)
    expect([text('sup', 'Acme'), text('cost', 0), text('cost', 0.0000001), text('cost', 1234567.5), text('ok', true), text('ok', false), text('ok', undefined), text('sup', undefined)])
      .toEqual(['Acme', '0', '0.0000001', '1234567.5', 'yes', '', '', ''])
  })
})
