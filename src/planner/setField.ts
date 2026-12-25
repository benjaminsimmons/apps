/** The fields the selecting page's Set field box can set on every selected task, each with the control it needs, and
 * the task change a chosen value makes ("Copy sprint planning layout and method for working through a list or search
 * results to select items then allow actions on selected tasks": "Set field with dropdown or text box depending on
 * field type"). Pure. */
import type { CustomField, FocusPlan, Priority, Size, Waiting } from './types.ts'
import type { TaskChanges } from './tasks.ts'
import { WAITING } from './waiting.ts'
import { SIZES } from './estimates.ts'
import { customKey } from './customFields.ts'

/** One choice in a drop-down: the value it sets, and its words. */
export interface SetOption { value: string; label: string }

/** A field Set field can set: `choice` shows a drop-down of `options`, `date` a date box, `text` and `number` a text box. */
export interface SetField {
  /** `due`, `important`, `waiting`, `priority`, `focus`, `size`, or `custom:` and a field's id. */
  key: string
  label: string
  kind: 'choice' | 'date' | 'text' | 'number'
  /** Only for `choice`. */
  options?: SetOption[]
}

const CUSTOM = 'custom:'

function customField(field: CustomField): SetField | null {
  const base = { key: customKey(field.id), label: field.name }
  switch (field.type) {
    case 'text':
    case 'link':
      return { ...base, kind: 'text' }
    case 'number':
      return { ...base, kind: 'number' }
    case 'date':
      return { ...base, kind: 'date' }
    case 'choice':
      return { ...base, kind: 'choice', options: [...(field.options ?? []).map((o) => ({ value: o, label: o })), { value: '', label: 'Clear it' }] }
    case 'check':
      return { ...base, kind: 'choice', options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }] }
    default:
      return null
  }
}

/** `plans` is the open Focus plans when the planning extras are on, undefined when they are off; `custom` the live custom fields. */
export function setFields(plans: FocusPlan[] | undefined, custom: CustomField[]): SetField[] {
  const fields: SetField[] = [
    { key: 'due', label: 'Due date', kind: 'date' },
    { key: 'important', label: 'Starred', kind: 'choice', options: [{ value: 'yes', label: 'Starred' }, { value: 'no', label: 'Not starred' }] },
    { key: 'waiting', label: 'Waiting for you', kind: 'choice', options: [...WAITING.map(([value, label]) => ({ value, label })), { value: '', label: 'Nothing' }] },
  ]
  if (plans !== undefined) {
    fields.push({ key: 'priority', label: 'Priority', kind: 'choice', options: [
      { value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' }, { value: '', label: 'No priority' },
    ] })
    if (plans.length > 0) {
      fields.push({ key: 'focus', label: 'Focus plan', kind: 'choice', options: [...plans.map((p) => ({ value: p.id, label: p.name })), { value: '', label: 'No Focus plan' }] })
    }
    fields.push({ key: 'size', label: 'Size', kind: 'choice', options: [...SIZES.map((s) => ({ value: s.size, label: s.label })), { value: '', label: 'No size' }] })
  }
  for (const f of custom) {
    const field = customField(f)
    if (field !== null) fields.push(field)
  }
  return fields
}

/** The change that sets the field to the value: an option's value for a drop-down, the box's text otherwise. */
export function setChange(field: SetField, value: string): TaskChanges {
  if (field.key.startsWith(CUSTOM)) {
    const text = value.trim()
    return { custom: { [field.key.slice(CUSTOM.length)]: text === '' ? null : text } }
  }
  switch (field.key) {
    case 'due': {
      const text = value.trim()
      return { due: text === '' ? null : text }
    }
    case 'important':
      return { important: value === 'yes' }
    case 'waiting':
      return { waiting: value === '' ? null : value as Waiting }
    case 'priority':
      return { priority: value as Priority }
    case 'focus':
      return { focusId: value === '' ? null : value }
    case 'size':
      return { estimate: value === '' ? null : value as Size }
    default:
      return {}
  }
}
