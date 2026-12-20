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
