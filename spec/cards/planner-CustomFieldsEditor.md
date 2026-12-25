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
- **section**: a `<section className="fields-editor" aria-labelledby="fields-title">` with `<h2 id="fields-title">Custom fields</h2>` and then a `<p>` reading `Add your own fields to every task, such as Supplier or Cost. They show after Planner's own fields in a task's details. If a list uses a task layout, add the field to that layout below and put it where you want it.`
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
<<<<<<< SEARCH
      <p>Add your own fields to every task, such as Supplier or Cost. They show after Planner's own fields in a task's details. If a list uses a task layout, tick the field in that layout below.</p>
=======
      <p>Add your own fields to every task, such as Supplier or Cost. They show after Planner's own fields in a task's details. If a list uses a task layout, add the field to that layout below and put it where you want it.</p>
>>>>>>> REPLACE
```
