/** The selecting page's Set field box ("Copy sprint planning layout and method for working through a list or search
 * results to select items then allow actions on selected tasks"): choose a field, then choose its value from a
 * drop-down or type it in a box, by the field's kind, and press Set field. */
import { useState, type JSX } from 'react'
import type { TaskChanges } from './tasks.ts'
import { setChange, type SetField } from './setField.ts'

export interface SetFieldBoxProps {
  /** The fields that can be set, from `setFields`. */
  fields: SetField[]
  /** True while nothing is selected: Set field stays off. */
  disabled: boolean
  /** Makes the change on every selected task. */
  onSet: (changes: TaskChanges) => void
}

/** Keeps an option whose value is '', such as Nothing, apart from no choice. */
const OPTION = 'v:'

function ValueControl({ field, value, onValue }: { field: SetField; value: string | null; onValue: (v: string | null) => void }): JSX.Element {
  if (field.kind === 'choice') {
    return (
      <select aria-label={field.label} value={value === null ? '' : OPTION + value}
        onChange={(e) => onValue(e.target.value === '' ? null : e.target.value.slice(OPTION.length))}>
        <option value="">Choose a value</option>
        {(field.options ?? []).map((o) => <option key={o.value} value={OPTION + o.value}>{o.label}</option>)}
      </select>
    )
  }
  const box = field.kind === 'date'
    ? <input type="date" aria-label={field.label} value={value ?? ''} onChange={(e) => onValue(e.target.value)} />
    : <input type="text" autoComplete="off" inputMode={field.kind === 'number' ? 'decimal' : undefined} aria-label={field.label}
      value={value ?? ''} onChange={(e) => onValue(e.target.value)} />
  return <>{box}<span className="hint">Leave it blank to clear it.</span></>
}

export function SetFieldBox({ fields, disabled, onSet }: SetFieldBoxProps): JSX.Element {
  const [key, setKey] = useState('')
  /** null: a drop-down with nothing chosen. */
  const [value, setValue] = useState<string | null>(null)
  const field = fields.find((f) => f.key === key)
  const choose = (next: string) => {
    setKey(next)
    setValue(fields.find((f) => f.key === next)?.kind === 'choice' ? null : '')
  }
  return (
    <span className="select-move">
      <select aria-label="Field" value={key} onChange={(e) => choose(e.target.value)}>
        <option value="">Choose a field</option>
        {fields.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
      </select>
      {field !== undefined && <ValueControl key={field.key} field={field} value={value} onValue={setValue} />}
      <button type="button" className="secondary" disabled={disabled || field === undefined || value === null}
        onClick={() => { if (field !== undefined && value !== null) onSet(setChange(field, value)) }}>Set field</button>
    </span>
  )
}
