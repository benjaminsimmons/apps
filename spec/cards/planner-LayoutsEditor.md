# planner LayoutsEditor.tsx

**File:** `src/planner/LayoutsEditor.tsx`
**Tests:** `tests/planner-LayoutsEditor.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/layouts.ts`, `src/planner/LayoutEditor.tsx`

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
- **new-layout**: after the layouts, a `<form className="new-layout">` with a visible `<label htmlFor="new-layout">` reading `New layout`, `<input id="new-layout" type="text" autoComplete="off">` and `<button type="submit">` reading `Add layout`. Submitting calls `preventDefault()` and `onAdd(text)`; the input empties only when that returns true.
- **layout-list**: one `LayoutEditor` per layout, in order, with `offered` the `layoutFields(fields ?? [])`, leaving out the extras fields when `extras` is false. `onEdit` gets `{ fields }` or `{ name }`.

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
import { useState } from 'react'
import type { JSX } from 'react'
import type { CustomField, LayoutField, TaskLayout } from './types.ts'
import { layoutFields } from './layouts.ts'
import { LayoutEditor } from './LayoutEditor.tsx'

export interface LayoutsEditorProps {
  layouts: TaskLayout[]
  /** The custom fields, offered after the built-in ones. */
  fields?: CustomField[]
  /** With the extras off, the extras fields (Priority, Focus plan, Size, Tokens) are not offered. */
  extras: boolean
  onAdd: (name: string) => boolean
  onEdit: (layoutId: string, changes: { name?: string; fields?: LayoutField[] }) => boolean
  onDelete: (layoutId: string) => void
}

export function LayoutsEditor(props: LayoutsEditorProps): JSX.Element {
  const [newLayoutName, setNewLayoutName] = useState('')
  
  const offered = layoutFields(props.fields ?? []).filter((f) => props.extras || !f.extras)
  
  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (newLayoutName.trim() === '') return
    const success = props.onAdd(newLayoutName.trim())
    if (success) setNewLayoutName('')
  }
  
  return (
    <section className="layouts-editor" aria-labelledby="layouts-title">
      <h2 id="layouts-title">Task layouts</h2>
      <p>A layout is the form Task details shows: which fields, and in what order, such as Due date and Reminder for dated work, or Notes and Steps for a checklist. Pick one for a list in its List options. Hidden fields keep their values.</p>
      
      {props.layouts.length === 0 ? (
        <p>No layouts yet: every task shows all its fields.</p>
      ) : (
        props.layouts.map((layout) => (
          <LayoutEditor key={layout.id} layout={layout} offered={offered} onFields={(fields) => { props.onEdit(layout.id, { fields }) }}
            onRename={(name) => props.onEdit(layout.id, { name })} onDelete={() => props.onDelete(layout.id)} />
        ))
      )}
      
      <form className="new-layout" onSubmit={handleAdd}>
        <label htmlFor="new-layout">New layout</label>
        <input
          id="new-layout"
          type="text"
          autoComplete="off"
          value={newLayoutName}
          onChange={(e) => setNewLayoutName(e.target.value)}
        />
        <button type="submit">Add layout</button>
      </form>
    </section>
  )
}
```
