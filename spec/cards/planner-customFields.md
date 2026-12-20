# planner customFields.ts

**File:** `src/planner/customFields.ts`
**Tests:** `tests/planner-customFields.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/builtInFields.ts`, `src/planner/lists.ts`, `src/planner/dates.ts`, `src/planner/order.ts`

## Purpose
Fields a person makes and their values on tasks. Pure functions that return new data.

## Interface
```ts
export const FIELD_TYPES: { type: FieldType; label: string }[] = [
export type CustomChanges = Record<string, CustomValue | null>
export const customKey = (id: string): `custom:${string}` => `custom:${id}`
export function liveFields(data: PlannerData): CustomField[]
export function addField(data: PlannerData, name: string, type: FieldType, options: string[], id: string, now: Date): PlannerData
export function editField(data: PlannerData, fieldId: string, changes: { name?: string; options?: string[] }, now: Date): PlannerData
export function deleteField(data: PlannerData, fieldId: string, now: Date): PlannerData
export function orderFields(data: PlannerData, ids: string[], now: Date): PlannerData
export function checkCustom(data: PlannerData, was: Record<string, CustomValue> | undefined, changes: CustomChanges): CustomChanges
export function mergeCustom(was: Record<string, CustomValue> | undefined, checked: CustomChanges): Record<string, CustomValue> | undefined
export function valueText(field: CustomField, value: CustomValue | undefined): string
export function optionsFor(field: CustomField, value: CustomValue | undefined): string[]
```

## Rules
- **names**: needed, and not one used by a live field or by Planner's own fields and columns.
- **options**: trimmed, no blanks or repeats, at least one, at most 200 of 100 characters.
- **type**: never changes. A field of a type this version does not know is kept and not shown.
- **delete**: sets `deleted`; the tasks' values stay.
- **values**: read by type; a wrong one throws with the field's name. A removed option is allowed while the task still has it. A number too long to keep exactly is refused.
- **merge**: only the fields named change.

## Out of scope
The screens.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { CustomField, CustomValue, FieldType, PlannerData } from './types.ts'
import { live } from '../shared/records.ts'
import { LAYOUT_FIELDS } from './builtInFields.ts'
import { checkName, PlannerError } from './lists.ts'
import { isValidDate } from './dates.ts'
import { rerank } from './order.ts'

/** The types of field a person can make, in the order they are offered. */
export const FIELD_TYPES: { type: FieldType; label: string }[] = [
  { type: 'text', label: 'Text' },
  { type: 'number', label: 'Number' },
  { type: 'date', label: 'Date' },
  { type: 'choice', label: 'Drop-down' },
  { type: 'check', label: 'Check box' },
]
const MAX_TEXT = 500
const MAX_OPTION = 100
const MAX_OPTIONS = 200
/** Names Planner's own fields and spreadsheet columns use, so no two fields read the same. */
const OWN_NAMES = ['Title', 'Done', 'Due', 'Important', 'My Day', 'Created', 'Completed', ...LAYOUT_FIELDS.map((f) => f.label)]

/** A field's values as given: text as typed, or a value of the field's own type; null or blank takes the value off. */
export type CustomChanges = Record<string, CustomValue | null>

/** The name a layout uses for a custom field. */
export const customKey = (id: string): `custom:${string}` => `custom:${id}`

/** The fields to show, in order. A type from a later version is left out here and kept in the file. */
export function liveFields(data: PlannerData): CustomField[] {
  const known = live(data.fields ?? []).filter((f) => FIELD_TYPES.some((t) => t.type === f.type))
  return known.sort((a, b) => (a.rank ?? Infinity) === (b.rank ?? Infinity) ? 0 : (a.rank ?? Infinity) - (b.rank ?? Infinity))
}

function checkFieldName(data: PlannerData, name: string, id: string): string {
  const others = live(data.fields ?? []).filter((f) => f.id !== id)
  return checkName(name, 'field', [...OWN_NAMES, ...others.map((f) => f.name)])
}

function checkOptions(options: string[]): string[] {
  const kept = [...new Set(options.map((o) => o.trim()).filter((o) => o !== ''))]
  if (kept.length === 0) throw new PlannerError('Give the drop-down at least one option.')
  if (kept.length > MAX_OPTIONS) throw new PlannerError('A drop-down can have at most 200 options.')
  if (kept.some((o) => o.length > MAX_OPTION)) throw new PlannerError('Options can be at most 100 characters.')
  return kept
}

/** Adds a field after the others. `options` is used only for a drop-down. */
export function addField(data: PlannerData, name: string, type: FieldType, options: string[], id: string, now: Date): PlannerData {
  const field: CustomField = { id, name: checkFieldName(data, name, id), type, updatedAt: now.toISOString() }
  if (!FIELD_TYPES.some((t) => t.type === type)) throw new PlannerError('Choose a type for the field.')
  if (type === 'choice') field.options = checkOptions(options)
  return { ...data, fields: [...(data.fields ?? []), field] }
}

export function editField(data: PlannerData, fieldId: string, changes: { name?: string; options?: string[] }, now: Date): PlannerData {
  const field = liveFields(data).find((f) => f.id === fieldId)
  if (field === undefined) return data
  const next = { ...field, updatedAt: now.toISOString() }
  if (changes.name !== undefined) next.name = checkFieldName(data, changes.name, fieldId)
  if (changes.options !== undefined && field.type === 'choice') next.options = checkOptions(changes.options)
  return { ...data, fields: data.fields?.map((f) => (f.id === fieldId ? next : f)) }
}

/** Hides the field. The tasks keep their values, so nothing typed is lost. */
export function deleteField(data: PlannerData, fieldId: string, now: Date): PlannerData {
  if (!live(data.fields ?? []).some((f) => f.id === fieldId)) return data
  return { ...data, fields: data.fields?.map((f) => (f.id === fieldId ? { ...f, deleted: true, updatedAt: now.toISOString() } : f)) }
}

export function orderFields(data: PlannerData, ids: string[], now: Date): PlannerData {
  return { ...data, fields: rerank(data.fields ?? [], ids, now.toISOString()) }
}

const NUMBER = /^[-+]?(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?$/
function readNumber(name: string, text: string): number {
  const value = NUMBER.test(text) && /\d/.test(text) ? Number(text.replaceAll(',', '')) : NaN
  if (!Number.isFinite(value)) throw new PlannerError(name + ': write a number, such as 12.50.')
  if (Math.abs(value) > Number.MAX_SAFE_INTEGER) throw new PlannerError(name + ': that number is too long to keep exactly. Use a Text field for it.')
  return value
}

function readValue(field: CustomField, value: CustomValue | null, was: CustomValue | undefined): CustomValue | null {
  const text = value === null ? '' : String(value).trim()
  if (text === '') return null
  switch (field.type) {
    case 'number': return readNumber(field.name, text)
    case 'check':
      if (['yes', 'true'].includes(text.toLowerCase())) return true
      if (['no', 'false'].includes(text.toLowerCase())) return null
      throw new PlannerError(field.name + ': use yes or no.')
    case 'date':
      if (!isValidDate(text)) throw new PlannerError(field.name + ': choose a real date.')
      return text
    case 'choice':
      if (!(field.options ?? []).includes(text) && text !== was) throw new PlannerError(field.name + ': choose one of its options.')
      return text
    default:
      if (text.length > MAX_TEXT) throw new PlannerError(field.name + ': use at most 500 characters.')
      return text
  }
}

/** The changes as values of each field's type, null for one taken off. `was` is what the task holds now. Throws for a value the field cannot hold. A field deleted meanwhile still takes its value, so nothing typed is lost. */
export function checkCustom(data: PlannerData, was: Record<string, CustomValue> | undefined, changes: CustomChanges): CustomChanges {
  return Object.fromEntries(Object.entries(changes).map(([id, value]) => {
    const field = data.fields?.find((f) => f.id === id)
    if (field === undefined) throw new PlannerError('That custom field no longer exists.')
    return [id, readValue(field, value, was?.[id])]
  }))
}

/** A task's values with checked changes made; every other value is kept. Undefined when none are left. */
export function mergeCustom(was: Record<string, CustomValue> | undefined, checked: CustomChanges): Record<string, CustomValue> | undefined {
  const entries = Object.entries({ ...was, ...checked }).filter((e): e is [string, CustomValue] => e[1] !== null)
  return entries.length === 0 ? undefined : Object.fromEntries(entries)
}

/** A value as text: what its box holds and what the spreadsheet shows. A ticked box is `yes`. */
export function valueText(field: CustomField, value: CustomValue | undefined): string {
  if (field.type === 'check') return value === true ? 'yes' : ''
  // Never 1e-7, which the box could not read back.
  if (typeof value === 'number') return value.toLocaleString('en', { useGrouping: false, maximumFractionDigits: 20 })
  return String(value ?? '')
}

/** A drop-down's options, with the task's own value first when that option has been removed. */
export function optionsFor(field: CustomField, value: CustomValue | undefined): string[] {
  const options = field.options ?? []
  const text = valueText(field, value)
  return text === '' || options.includes(text) ? options : [text, ...options]
}
```
