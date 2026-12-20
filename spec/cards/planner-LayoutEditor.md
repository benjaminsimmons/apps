# planner LayoutEditor.tsx

**File:** `src/planner/LayoutEditor.tsx`
**Tests:** `tests/planner-LayoutEditor.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/layouts.ts`, `src/planner/useDragOrder.ts`

## Purpose
One task layout in Settings: the fields on its form in order, the ones that are not, and its name.

## Interface
```ts
import type { JSX } from 'react'
import type { LayoutField, TaskLayout } from './types.ts'

export interface LayoutEditorProps {
  layout: TaskLayout
  /** The fields that can be shown, with their labels. `layout.fields` can hold others, which are not shown and stay where they are. */
  offered: { field: LayoutField; label: string }[]
  /** The layout's whole new list of fields. */
  onFields: (fields: LayoutField[]) => void
  onRename: (name: string) => boolean
  onDelete: () => void
}

export function LayoutEditor(props: LayoutEditorProps): JSX.Element
```

## Rules
- **box**: a `<fieldset className="layout">` with a `<legend>` reading `layout.name`.
- **shown**: `const shown = layout.fields.filter((f) => offered.some((o) => o.field === f))`, the order shown. A new order of `shown` is saved with `onFields(placeShown(layout.fields, next))` (`placeShown` is from `layouts.ts`).
- **rename**: first, a `<form className="field-edit">` with `<input type="text" autoComplete="off" aria-label={'Layout name: ' + layout.name}>`, held in state that starts as `layout.name`, and `<button type="submit" className="secondary" aria-label={'Rename layout: ' + layout.name}>Rename</button>`. Submitting calls `preventDefault()` and keeps the result of `onRename(name)` in state; while it is true and the name has not been typed in since, `<p role="status">Layout renamed.</p>` shows after the form.
- **on-form**: with at least one field shown, `<p>On the form, after Title. Drag to reorder.</p>` and `<ul className="areas">`; with none, only `<p>Nothing yet: Task details shows only the title.</p>` and no `<ul>`.
- **row**: one `<li key={field} data-field={field}>` per shown field, spreading `drag.rowProps(field)`, with `className` `drop-target` when `drag.over === field && drag.dragging !== field` and `''` otherwise. `drag` is `useDragOrder(shown, (ids) => …save the new order…, 'layout-field')`; its ids are strings, so cast them back with `as LayoutField[]`. Inside: `<span>` with the label, then the buttons, each `type="button" className="secondary"`: `↑` with `aria-label` `'Move up: ' + label` (not on the first row), `↓` with `'Move down: ' + label` (not on the last row), and `Remove` with `'Remove: ' + label`.
- **move**: Move up and Move down swap the field with its neighbour in a copy of `shown` and save that order.
- **remove**: calls `onFields` with `layout.fields` without that field.
- **not-on-form**: only when some offered field is not in `layout.fields`: `<p>Not on the form</p>` and `<div className="choices">` with one `<button type="button" className="secondary">` per such field, in `offered` order, reading `Add ` and the label as one text (`{'Add ' + label}`), calling `onFields([...layout.fields, field])`.
- **delete**: last, `<button type="button" className="danger" aria-label={'Delete layout: ' + layout.name}>Delete layout</button>` calling `onDelete`.

## Out of scope
Checking the name (the action does), and which fields are offered.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState } from 'react'
import { placeShown } from './layouts.ts'
import { useDragOrder } from './useDragOrder.ts'
import type { JSX } from 'react'
import type { LayoutField, TaskLayout } from './types.ts'

export interface LayoutEditorProps {
  layout: TaskLayout
  /** The fields that can be shown, with their labels. `layout.fields` can hold others, which are not shown and stay where they are. */
  offered: { field: LayoutField; label: string }[]
  /** The layout's whole new list of fields. */
  onFields: (fields: LayoutField[]) => void
  onRename: (name: string) => boolean
  onDelete: () => void
}

export function LayoutEditor(props: LayoutEditorProps): JSX.Element {
  const { layout, offered, onFields, onRename, onDelete } = props
  const [name, setName] = useState(layout.name)
  const [renameStatus, setRenameStatus] = useState<'idle' | 'success'>('idle')
  
  const shown = layout.fields.filter((f) => offered.some((o) => o.field === f))
  
  const drag = useDragOrder(shown, (ids) => {
    onFields(placeShown(layout.fields, ids as LayoutField[]))
  }, 'layout-field')
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const success = onRename(name)
    if (success) {
      setRenameStatus('success')
    }
  }
  
  const handleMoveUp = (field: LayoutField) => {
    const index = shown.indexOf(field)
    if (index <= 0) return
    const next = [...shown]
    ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
    onFields(placeShown(layout.fields, next))
  }
  
  const handleMoveDown = (field: LayoutField) => {
    const index = shown.indexOf(field)
    if (index >= shown.length - 1) return
    const next = [...shown]
    ;[next[index], next[index + 1]] = [next[index + 1], next[index]]
    onFields(placeShown(layout.fields, next))
  }
  
  const handleRemove = (field: LayoutField) => {
    onFields(layout.fields.filter((f) => f !== field))
  }
  
  const handleAdd = (field: LayoutField) => {
    onFields([...layout.fields, field])
  }
  
  const notShown = offered.filter((o) => !layout.fields.includes(o.field))
  
  return (
    <fieldset className="layout">
      <legend>{layout.name}</legend>
      
      <form className="field-edit" onSubmit={handleSubmit}>
        <input
          type="text"
          autoComplete="off"
          aria-label={'Layout name: ' + layout.name}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" className="secondary" aria-label={'Rename layout: ' + layout.name}>
          Rename
        </button>
        {renameStatus === 'success' && (
          <p role="status">Layout renamed.</p>
        )}
      </form>
      
      {shown.length > 0 ? (
        <>
          <p>On the form, after Title. Drag to reorder.</p>
          <ul className="areas">
            {shown.map((field) => {
              const offeredField = offered.find((o) => o.field === field)!
              const isDragging = drag.dragging === field
              const isOver = drag.over === field
              const className = isOver && !isDragging ? 'drop-target' : ''
              
              return (
                <li 
                  key={field} 
                  data-field={field}
                  {...drag.rowProps(field)}
                  className={className}
                >
                  <span>{offeredField.label}</span>
                  {shown.indexOf(field) > 0 && (
                    <button
                      type="button"
                      className="secondary"
                      aria-label={'Move up: ' + offeredField.label}
                      onClick={() => handleMoveUp(field)}
                    >
                      ↑
                    </button>
                  )}
                  {shown.indexOf(field) < shown.length - 1 && (
                    <button
                      type="button"
                      className="secondary"
                      aria-label={'Move down: ' + offeredField.label}
                      onClick={() => handleMoveDown(field)}
                    >
                      ↓
                    </button>
                  )}
                  <button
                    type="button"
                    className="secondary"
                    aria-label={'Remove: ' + offeredField.label}
                    onClick={() => handleRemove(field)}
                  >
                    Remove
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      ) : (
        <p>Nothing yet: Task details shows only the title.</p>
      )}
      
      {notShown.length > 0 && (
        <>
          <p>Not on the form</p>
          <div className="choices">
            {notShown.map((o) => (
              <button
                key={o.field}
                type="button"
                className="secondary"
                onClick={() => handleAdd(o.field)}
              >
                {'Add ' + o.label}
              </button>
            ))}
          </div>
        </>
      )}
      
      <button
        type="button"
        className="danger"
        aria-label={'Delete layout: ' + layout.name}
        onClick={onDelete}
      >
        Delete layout
      </button>
    </fieldset>
  )
}
```
