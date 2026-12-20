import { useState } from 'react'
import type { JSX } from 'react'
import type { CustomField, LayoutField, TaskLayout } from './types.ts'
import { layoutFields } from './layouts.ts'

export interface LayoutsEditorProps {
  layouts: TaskLayout[]
  /** The custom fields, offered after the built-in ones. */
  fields?: CustomField[]
  /** With the extras off, the extras fields (Priority, Focus plan, Size, Tokens) are not offered. */
  extras: boolean
  onAdd: (name: string) => boolean
  onEdit: (layoutId: string, changes: { fields: LayoutField[] }) => boolean
  onDelete: (layoutId: string) => void
}

export function LayoutsEditor(props: LayoutsEditorProps): JSX.Element {
  const [newLayoutName, setNewLayoutName] = useState('')
  
  const toggle = (layout: TaskLayout, field: LayoutField, on: boolean) =>
    props.onEdit(layout.id, { fields: on ? [...layout.fields, field] : layout.fields.filter((f) => f !== field) })
  
  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (newLayoutName.trim() === '') return
    const success = props.onAdd(newLayoutName.trim())
    if (success) setNewLayoutName('')
  }
  
  return (
    <section className="layouts-editor" aria-labelledby="layouts-title">
      <h2 id="layouts-title">Task layouts</h2>
      <p>A layout is a set of the fields Task details shows, such as Due date and Reminder for dated work, or Notes and Steps for a checklist. Pick one for a list in its List options. Hidden fields keep their values.</p>
      
      {props.layouts.length === 0 ? (
        <p>No layouts yet: every task shows all its fields.</p>
      ) : (
        props.layouts.map((layout) => (
          <fieldset className="layout" key={layout.id}>
            <legend>{layout.name}</legend>
            {layoutFields(props.fields ?? [])
              .filter((f) => props.extras || !f.extras)
              .map((field) => (
                <div key={field.field}>
                  <input
                    type="checkbox"
                    id={`layout-${layout.id}-${field.field}`}
                    checked={layout.fields.includes(field.field)}
                    onChange={(e) => toggle(layout, field.field, e.target.checked)}
                  />
                  <label htmlFor={`layout-${layout.id}-${field.field}`}>{field.label}</label>
                </div>
              ))}
            <button
              type="button"
              className="danger"
              aria-label={`Delete layout: ${layout.name}`}
              onClick={() => props.onDelete(layout.id)}
            >
              Delete layout
            </button>
          </fieldset>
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
