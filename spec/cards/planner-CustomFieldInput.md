# planner CustomFieldInput.tsx

**File:** `src/planner/CustomFieldInput.tsx`
**Tests:** `tests/planner-CustomFieldInput.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/customFields.ts`, `src/planner/ClearDate.tsx`

## Purpose
One custom field in Task details: its label and the right box for its type.

## Interface
```ts
import type { JSX } from 'react'
import type { CustomField, CustomValue } from './types.ts'

export interface CustomFieldInputProps {
  field: CustomField
  /** What the task has saved for the field; undefined when nothing. */
  saved: CustomValue | undefined
  /** What was typed since the panel opened; undefined when the field has not been changed. */
  typed: string | undefined
  /** The box's new text; `yes` for a ticked box and `''` for an empty one. */
  onChange: (text: string) => void
}

export function CustomFieldInput(props: CustomFieldInputProps): JSX.Element
```

## Rules
- **value**: the text shown is `typed ?? valueText(field, saved)` (`valueText` from `customFields.ts`).
- **id**: every box has `id={'detail-custom-' + field.id}`, and a visible `<label htmlFor>` with that id reading `field.name`. The label comes before the box, in a fragment, except for `check`.
- **text**: type `text` is an `<input type="text" autoComplete="off">`.
- **number**: type `number` is an `<input type="text" inputMode="decimal" autoComplete="off">` (not `type="number"`, which hides what cannot be read).
- **date**: type `date` is, after the label, a `<span className="date-box">` holding `<input type="date">` and then `<ClearDate box={the id} what={field.name} />`.
- **choice**: type `choice` is a `<select>` with `<option value="">Not set</option>` first, then one option per entry of `optionsFor(field, saved)` (from `customFields.ts`), its value and text both the entry.
- **check**: type `check` is `<div className="check">` holding first an `<input type="checkbox">`, checked when the text is `yes`, then the label. Ticking calls `onChange('yes')` and unticking `onChange('')`.
- Every other box calls `onChange` with the box's value.

## Out of scope
Checking the value (the save does that), and deciding which fields show.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useMemo } from 'react'
import type { JSX } from 'react'
import type { CustomField, CustomValue } from './types.ts'
import { valueText, optionsFor } from './customFields.ts'
import { ClearDate } from './ClearDate.tsx'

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
```
