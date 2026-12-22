import { describe, expect, it } from 'vitest'
import {
  ALL_FIELDS, LAYOUT_FIELDS, addLayout, deleteLayout, editLayout, layoutFields, layouts, listLayout, ownLayout, placeShown, setListLayout, shownFields, taskLayout,
} from '../src/planner/layouts.ts'
import { exportJson, mergeData, parseJson } from '../src/planner/transfer.ts'
import { setMoveButtons, stampSettings } from '../src/planner/viewSettings.ts'
import type { LayoutField } from '../src/planner/types.ts'
import { sampleData, T1 } from './planner-fixtures.ts'

const withLayouts = () => {
  const d = sampleData()
  d.settings = { extras: true, layouts: [
    { id: 'dated', name: 'Dated work', fields: ['due', 'remind', 'repeat'] },
    { id: 'check', name: 'Checklist', fields: ['notes', 'steps'] },
  ] }
  d.lists[1] = { ...d.lists[1], layoutId: 'check' }
  return d
}

describe('planner layouts', () => {
  it('fields', () => {
    expect(LAYOUT_FIELDS.map((f) => [f.field, f.label, f.extras])).toEqual([
      ['list', 'List', false], ['due', 'Due date', false], ['remind', 'Reminder', false], ['repeat', 'Repeat', false],
      ['notes', 'Notes', false], ['doneWhen', 'Done when', false], ['waiting', 'Waiting for you', false], ['priority', 'Priority', true], ['focus', 'Focus plan', true],
      ['size', 'Size', true], ['tokens', 'Tokens', true], ['code', 'Spec cards and branch', true], ['steps', 'Steps', false],
    ])
    expect(ALL_FIELDS).toEqual(LAYOUT_FIELDS.map((f) => f.field))
    expect(new Set(ALL_FIELDS).size).toBe(ALL_FIELDS.length)
  })
  it('layouts', () => {
    expect(layouts(sampleData())).toEqual([])
    expect(layouts(withLayouts()).map((l) => l.id)).toEqual(['dated', 'check'])
  })
  it('add-layout', () => {
    const d = sampleData()
    const e = addLayout(d, '  Dated work ', 'n1')
    expect(e.settings).toEqual({ extras: false, layouts: [{ id: 'n1', name: 'Dated work', fields: ALL_FIELDS }] })
    expect(e.settings.layouts?.[0].fields).not.toBe(ALL_FIELDS)
    expect(() => addLayout(e, 'dated WORK', 'n2')).toThrow('You already have a layout called "Dated work".')
    expect(() => addLayout(e, '  ', 'n2')).toThrow('Give the layout a name.')
    expect(d.settings).toEqual({ extras: false })
  })
  it('edit-layout', () => {
    const d = withLayouts()
    const e = editLayout(d, 'dated', { fields: ['steps', 'due', 'nonsense' as never, 'due', 'list'] })
    expect(layouts(e)[0]).toEqual({ id: 'dated', name: 'Dated work', fields: ['steps', 'due', 'list'] })
    const later = withLayouts()
    later.settings.layouts![0].fields.push('later-field' as never)
    expect(layouts(editLayout(later, 'dated', { fields: ['later-field' as never, 'custom:' as never, 'due'] }))[0].fields).toEqual(['later-field', 'due'])
    expect(layouts(editLayout(d, 'dated', { name: 'DATED work' }))[0].name).toBe('DATED work')
    expect(() => editLayout(d, 'dated', { name: 'checklist' })).toThrow('You already have a layout called "Checklist".')
    expect(editLayout(d, 'nope', { name: 'X' })).toBe(d)
    expect(layouts(d)[0].fields).toEqual(['due', 'remind', 'repeat'])
  })
  it('custom: custom fields come after the built-in ones, and a deleted one keeps its tick', () => {
    const at = T1.toISOString()
    const fields = [{ id: 'c', name: 'Cost', type: 'number' as const, rank: 2, updatedAt: at }, { id: 's', name: 'Supplier', type: 'text' as const, rank: 1, updatedAt: at }]
    const d = { ...withLayouts(), fields }
    d.settings.layouts![0].fields.push('custom:gone')
    expect(layoutFields(fields).slice(-2)).toEqual([{ field: 'custom:c', label: 'Cost', extras: false }, { field: 'custom:s', label: 'Supplier', extras: false }])
    expect(shownFields(null, fields)).toEqual([...ALL_FIELDS, 'custom:c', 'custom:s'])
    expect(layouts(addLayout(d, 'New', 'n'))[2].fields).toEqual([...ALL_FIELDS, 'custom:s', 'custom:c'])
    expect(layouts(editLayout(d, 'dated', { fields: ['custom:gone', 'custom:c', 'custom:s', 'due'] }))[0].fields).toEqual(['custom:gone', 'custom:c', 'custom:s', 'due'])
  })
  it('place-shown: a new order of the fields on screen leaves hidden ones where they were', () => {
    const all: LayoutField[] = ['due', 'priority', 'notes', 'custom:gone', 'steps']
    expect(placeShown(all, ['steps', 'due', 'notes'])).toEqual(['steps', 'priority', 'due', 'custom:gone', 'notes'])
    expect(placeShown(all, ['due', 'notes', 'steps'])).toEqual(all)
  })
  it('two-devices: a new order made on one device survives a setting changed on the other', () => {
    const d = { ...withLayouts(), tasks: [] }
    const mac = stampSettings(d, editLayout(d, 'dated', { fields: ['repeat', 'due', 'remind'] }), T1)
    const phone = stampSettings(d, setMoveButtons(d, true), T1)
    for (const m of [mergeData(mac, phone), mergeData(phone, mac)]) {
      expect(layouts(m)[0].fields).toEqual(['repeat', 'due', 'remind'])
      expect(m.settings.moveButtons).toBe(true)
      expect(layouts(parseJson(exportJson(m)))[0].fields).toEqual(['repeat', 'due', 'remind'])
    }
  })
  it('delete-layout', () => {
    const d = withLayouts()
    const e = deleteLayout(d, 'check', T1)
    expect(layouts(e).map((l) => l.id)).toEqual(['dated'])
    expect(e.lists[1]).toMatchObject({ layoutId: null, updatedAt: T1.toISOString() })
    expect(e.lists[0]).toBe(d.lists[0])
    expect(deleteLayout(d, 'nope', T1)).toBe(d)
  })
  it('list-layout', () => {
    const d = withLayouts()
    const e = setListLayout(d, 'tasks', 'dated', T1)
    expect(e.lists[0]).toMatchObject({ layoutId: 'dated', updatedAt: T1.toISOString() })
    expect(setListLayout(e, 'tasks', null, T1).lists[0].layoutId).toBeNull()
    expect(setListLayout(d, 'tasks', 'gone', T1)).toBe(d)
    expect(setListLayout(d, 'nope', 'dated', T1)).toBe(d)
  })
  it('pick', () => {
    const d = withLayouts()
    expect(listLayout(d, 'shop')?.name).toBe('Checklist')
    expect(listLayout(d, 'tasks')).toBeNull()
    expect(listLayout(d, 'nope')).toBeNull()
    d.lists[0] = { ...d.lists[0], layoutId: 'gone' }
    expect(listLayout(d, 'tasks')).toBeNull()
  })
  it('shown', () => {
    expect(shownFields(null)).toEqual(ALL_FIELDS)
    expect(shownFields(layouts(withLayouts())[1])).toEqual(['notes', 'steps'])
  })
  it("task-layout: a task uses its own layout when it is still there, and otherwise its list's", () => {
    // "Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."
    const d = withLayouts()
    const task = (layoutId?: string) => ({ ...d.tasks[0], listId: d.lists[1].id, ...(layoutId !== undefined && { layoutId }) })
    expect([ownLayout(d, task())?.id, taskLayout(d, task())?.id]).toEqual([undefined, 'check'])
    expect([ownLayout(d, task('dated'))?.id, taskLayout(d, task('dated'))?.id]).toEqual(['dated', 'dated'])
    expect([ownLayout(d, task('gone')), taskLayout(d, task('gone'))?.id]).toEqual([null, 'check'])
    expect(taskLayout(d, { ...task(), listId: d.lists[0].id })).toBeNull()
  })
})
