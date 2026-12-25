import { useMemo } from 'react'
import type { JSX } from 'react'
import type { CustomField, CustomValue } from './types.ts'
import { valueText, optionsFor, safeLink } from './customFields.ts'
import { ClearDate } from './ClearDate.tsx'
import { AttachmentBox } from '../shared/AttachmentBox.tsx'

export interface CustomFieldInputProps {
  field: CustomField
  /** What the task has saved for the field; undefined when nothing. */
  saved: CustomValue | undefined
  /** What was typed since the panel opened; undefined when the field has not been changed. */
  typed: string | undefined
  /** The box's new text; `yes` for a ticked box and `''` for an empty one. */
  onChange: (text: string) => void
}

export function CustomFieldInput(props: CustomFieldInputProps): JSX.Element {
  const { field, saved, typed, onChange } = props
  
  const value = useMemo(() => {
    return typed ?? valueText(field, saved)
  }, [field, saved, typed])

  const id = `detail-custom-${field.id}`

  switch (field.type) {
    case 'text':
      return (
        <>
          <label htmlFor={id}>{field.name}</label>
          <input
            id={id}
            type="text"
            autoComplete="off"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        </>
      )
    
    case 'number':
      return (
        <>
          <label htmlFor={id}>{field.name}</label>
          <input
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        </>
      )
    
    case 'date':
      return (
        <>
          <label htmlFor={id}>{field.name}</label>
          <span className="date-box">
            <input
              id={id}
              type="date"
              value={value}
              onChange={(e) => onChange(e.target.value)}
            />
            <ClearDate box={id} what={field.name} />
          </span>
        </>
      )
    
    case 'choice':
      return (
        <>
          <label htmlFor={id}>{field.name}</label>
          <select
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">Not set</option>
            {optionsFor(field, saved).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </>
      )
    
    case 'link': {
      const href = safeLink(saved)
      return (
        <>
          <label htmlFor={id}>{field.name}</label>
          <span className="link-box">
            <input id={id} type="url" inputMode="url" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
            {href !== null && (href.startsWith('claude:')
              // A Claude link opens the Claude app, so it is not given a new browser tab.
              ? <a href={href}>Open {field.name}</a>
              : <a href={href} target="_blank" rel="noopener noreferrer">Open {field.name}</a>)}
          </span>
        </>
      )
    }

    case 'attachment':
      // Files go into the task's own folder at once; the field keeps that folder's link or path.
      return <AttachmentBox id={id} name={field.name} saved={value} onChange={onChange} />

    case 'check':
      return (
        <div className="check">
          <input
            type="checkbox"
            id={id}
            checked={value === 'yes'}
            onChange={(e) => onChange(e.target.checked ? 'yes' : '')}
          />
          <label htmlFor={id}>{field.name}</label>
        </div>
      )
    
    default: {
      // This should never happen due to the type system
      const _exhaustiveCheck: never = field.type;
      throw new Error(`Unsupported field type: ${_exhaustiveCheck}`)
    }
  }
}
