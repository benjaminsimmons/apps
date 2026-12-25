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
              const offeredField = offered.find((o) => o.field === field)
              if (offeredField === undefined) return null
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
