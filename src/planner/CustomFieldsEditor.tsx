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
      <p>Add your own fields to every task, such as Supplier or Cost. They show after Planner's own fields in a task's details. If a list uses a task layout, add the field to that layout below and put it where you want it.</p>
      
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
