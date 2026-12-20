# planner LayoutsEditor.tsx

**File:** `src/planner/LayoutsEditor.tsx`
**Tests:** `tests/planner-LayoutsEditor.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/layouts.ts`

## Purpose
The Task layouts section of Settings (Planner: named task screen layouts you can switch): make a layout, tick the
fields it shows, and delete it. A list picks its layout in List options; Task details can switch layout on the spot.

## Interface
```ts
import type { JSX } from 'react'
import type { LayoutField, TaskLayout } from './types.ts'

export interface LayoutsEditorProps {
  layouts: TaskLayout[]
  /** With the extras off, the extras fields (Priority, Focus plan, Size, Tokens) are not offered. */
  extras: boolean
  onAdd: (name: string) => boolean
  onEdit: (layoutId: string, changes: { fields: LayoutField[] }) => boolean
  onDelete: (layoutId: string) => void
}

export function LayoutsEditor(props: LayoutsEditorProps): JSX.Element
```

## Rules
- **section**: a `<section className="layouts-editor" aria-labelledby="layouts-title">` with `<h2 id="layouts-title">` reading `Task layouts` and a `<p>` reading `A layout is a set of the fields Task details shows, such as Due date and Reminder for dated work, or Notes and Steps for a checklist. Pick one for a list in its List options. Hidden fields keep their values.`
- **none**: when `layouts` is empty, a `<p>` reading `No layouts yet: every task shows all its fields.`
- **layout-list**: one `<fieldset className="layout">` per layout, in order, with a `<legend>` reading its name. Inside, one checkbox per entry of `LAYOUT_FIELDS` (from `layouts.ts`), in that order, leaving out the entries whose `extras` is true when `extras` is false: an `<input type="checkbox" id={'layout-' + layout.id + '-' + field}>`, checked when `field` is in `layout.fields`, and a visible `<label htmlFor>` with the field's `label`. Ticking or unticking calls `onEdit(layout.id, { fields })`, where `fields` is `layout.fields` with that one field added or removed; fields that are not offered stay as they were.
- **delete**: after the checkboxes, a `<button type="button" className="danger">` with `aria-label` `'Delete layout: '` + the name, showing `Delete layout`, that calls `onDelete(layout.id)`.
- **new-layout**: after the layouts, a `<form className="new-layout">` with a visible `<label htmlFor="new-layout">` reading `New layout`, `<input id="new-layout" type="text" autoComplete="off">` and `<button type="submit">` reading `Add layout`. Submitting calls `preventDefault()` and `onAdd(text)`; the input empties only when that returns true.
- **custom-fields**: the checkboxes follow `layoutFields(fields ?? [])`, so custom fields come after the built-in ones. The `fields` prop is optional.

## Shape
```tsx
const toggle = (layout: TaskLayout, field: LayoutField, on: boolean) =>
  props.onEdit(layout.id, { fields: on ? [...layout.fields, field] : layout.fields.filter((f) => f !== field) })
```

## Out of scope
Renaming a layout (delete it and add it again), ordering layouts, the order of fields (Task details keeps its own order).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { LayoutField, TaskLayout } from './types.ts'
import { LAYOUT_FIELDS } from './layouts.ts'
=======
import type { CustomField, LayoutField, TaskLayout } from './types.ts'
import { layoutFields } from './layouts.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  layouts: TaskLayout[]
  /** With the extras off, the extras fields (Priority, Focus plan, Size, Tokens) are not offered. */
=======
  layouts: TaskLayout[]
  /** The custom fields, offered after the built-in ones. */
  fields?: CustomField[]
  /** With the extras off, the extras fields (Priority, Focus plan, Size, Tokens) are not offered. */
>>>>>>> REPLACE
<<<<<<< SEARCH
            {LAYOUT_FIELDS
=======
            {layoutFields(props.fields ?? [])
>>>>>>> REPLACE
```
