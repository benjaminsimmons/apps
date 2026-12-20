# planner CustomFieldsEditor.tsx

**File:** `src/planner/CustomFieldsEditor.tsx`
**Tests:** `tests/planner-CustomFieldsEditor.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/customFields.ts`, `src/planner/CustomFieldRow.tsx`, `src/planner/useDragOrder.ts`, `src/planner/actions.ts`

## Purpose
The Custom fields section of Settings: make a field, and see the fields in order, each shown by `CustomFieldRow`.

## Interface
```ts
import type { JSX } from 'react'
import type { CustomField, FieldType } from './types.ts'

export interface CustomFieldsEditorProps {
  /** The fields to show, in order. */
  fields: CustomField[]
  onAdd: (name: string, type: FieldType, options: string[]) => boolean
  onEdit: (fieldId: string, changes: { name: string; options?: string[] }) => boolean
  onDelete: (fieldId: string) => boolean
  onOrder: (ids: string[]) => boolean
}

export function CustomFieldsEditor(props: CustomFieldsEditorProps): JSX.Element
```

## Rules
- **section**: a `<section className="fields-editor" aria-labelledby="fields-title">` with `<h2 id="fields-title">Custom fields</h2>` and then a `<p>` reading `Add your own fields to every task, such as Supplier or Cost. They show after Planner's own fields in a task's details. If a list uses a task layout, tick the field in that layout below.`
- **none**: with no fields, a `<p>` reading `No custom fields yet.` and no `<ul>`.
- **list**: otherwise `<ul className="areas">` with one `<CustomFieldRow>` per field, `key={field.id}`.
- **drag**: `const drag = useDragOrder(ids, (next) => { props.onOrder(next) }, 'field')`, where `ids` is the fields' ids in order. Each row gets `rowProps={drag.rowProps(field.id)}` and `over={drag.over === field.id && drag.dragging !== field.id}`.
- **move**: each row gets `onUp`, undefined for the first field, and `onDown`, undefined for the last. Each swaps the field with its neighbour in a copy of `ids` and calls `onOrder` with it.
- **row-handlers**: each row gets `field`, `onEdit={(changes) => props.onEdit(field.id, changes)}` and `onDelete={() => { props.onDelete(field.id) }}`.
- **add**: after the list, a `<form className="new-field">`: `<label htmlFor="new-field">New field</label>` with `<input id="new-field" type="text" autoComplete="off">`; `<label htmlFor="new-field-type">Type</label>` with `<select id="new-field-type">`, one option per entry of `FIELD_TYPES` (value `type`, text `label`), starting at `text`; only while the type is `choice`, `<label htmlFor="new-field-options">Options, one on each line</label>` with `<textarea id="new-field-options" rows={4}>`; and `<button type="submit">Add field</button>`.
- **submit**: calls `preventDefault()`, then `onAdd(name, type, options.split('\n'))`, with `[]` for the options when the type is not `choice`. Only when that returns true do the name and options empty and the type go back to `text`.

## Out of scope
Changing a field's type, and checking names and options (the action does, and its message shows at the top of the page).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState } from 'react'
import type { JSX } from 'react'
import type { CustomField, FieldType } from './types.ts'
import { FIELD_TYPES } from './customFields.ts'
import { useDragOrder } from './useDragOrder.ts'
import { CustomFieldRow } from './CustomFieldRow.tsx'

export interface CustomFieldsEditorProps {
  /** The fields to show, in order. */
  fields: CustomField[]
  onAdd: (name: string, type: FieldType, options: string[]) => boolean
  onEdit: (fieldId: string, changes: { name: string; options?: string[] }) => boolean
  onDelete: (fieldId: string) => boolean
  onOrder: (ids: string[]) => boolean
}

export function CustomFieldsEditor(props: CustomFieldsEditorProps): JSX.Element {
  const [name, setName] = useState('')
  const [type, setType] = useState<FieldType>('text')
  const [options, setOptions] = useState('')
  
  const ids = props.fields.map(f => f.id)
  const drag = useDragOrder(ids, (next) => { props.onOrder(next) }, 'field')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const optionsArray = type === 'choice' ? options.split('\n').filter(opt => opt.trim() !== '') : []
    if (props.onAdd(name, type, optionsArray)) {
      setName('')
      setOptions('')
      setType('text')
    }
  }

  return (
    <section className="fields-editor" aria-labelledby="fields-title">
      <h2 id="fields-title">Custom fields</h2>
      <p>Add your own fields to every task, such as Supplier or Cost. They show after Planner's own fields in a task's details. If a list uses a task layout, tick the field in that layout below.</p>
      
      {props.fields.length === 0 ? (
        <p>No custom fields yet.</p>
      ) : (
        <ul className="areas">
          {props.fields.map((field, i) => (
            <CustomFieldRow
              key={field.id}
              field={field}
              rowProps={drag.rowProps(field.id)}
              over={drag.over === field.id && drag.dragging !== field.id}
              onEdit={(changes) => props.onEdit(field.id, changes)}
              onDelete={() => props.onDelete(field.id)}
              onUp={i > 0 ? () => {
                const nextIds = [...ids]
                ;[nextIds[i], nextIds[i - 1]] = [nextIds[i - 1], nextIds[i]]
                props.onOrder(nextIds)
              } : undefined}
              onDown={i < ids.length - 1 ? () => {
                const nextIds = [...ids]
                ;[nextIds[i], nextIds[i + 1]] = [nextIds[i + 1], nextIds[i]]
                props.onOrder(nextIds)
              } : undefined}
            />
          ))}
        </ul>
      )}
      
      <form className="new-field" onSubmit={handleSubmit}>
        <label htmlFor="new-field">New field</label>
        <input 
          id="new-field" 
          type="text" 
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        
        <label htmlFor="new-field-type">Type</label>
        <select
          id="new-field-type"
          value={type}
          onChange={(e) => setType(e.target.value as FieldType)}
        >
          {FIELD_TYPES.map(({ type: t, label }) => (
            <option key={t} value={t}>{label}</option>
          ))}
        </select>
        
        {type === 'choice' && (
          <>
            <label htmlFor="new-field-options">Options, one on each line</label>
            <textarea 
              id="new-field-options" 
              rows={4}
              value={options}
              onChange={(e) => setOptions(e.target.value)}
            />
          </>
        )}
        
        <button type="submit">Add field</button>
      </form>
    </section>
  )
}
```
