# planner SetFieldBox.tsx

**File:** `src/planner/SetFieldBox.tsx`
**Tests:** `tests/planner-SetFieldBox.test.tsx`
**Depends on:** `src/planner/tasks.ts`, `src/planner/setField.ts`

## Purpose
The selecting page's Set field box ("Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks"): choose a field, then choose its value from a drop-down or type it in a box, by the field's kind, and press Set field.

## Interface
```ts
import type { JSX } from 'react'
import type { TaskChanges } from './tasks.ts'
import type { SetField } from './setField.ts'

export interface SetFieldBoxProps {
  /** The fields that can be set, from `setFields`. */
  fields: SetField[]
  /** True while nothing is selected: Set field stays off. */
  disabled: boolean
  /** Makes the change on every selected task. */
  onSet: (changes: TaskChanges) => void
}

export function SetFieldBox(props: SetFieldBoxProps): JSX.Element
```

## Rules
- **field**: everything sits in one `<span className="select-move">`. First a `<select aria-label="Field">` whose first option is `Choose a field` (value `''`), then one option per field: value its `key`, text its `label`. Until a field is chosen, no value control shows.
- **choice**: for a `choice` field, a `<select>` whose `aria-label` is the field's label: first `Choose a value` (value `''`), then each option with value `'v:' + option.value` and text `option.label`. The `v:` keeps an option whose value is `''`, such as `Nothing`, apart from no choice. Choosing `Choose a value` again means no choice.
- **box**: for a `date` field, an `<input type="date">`; for `text`, an `<input type="text" autoComplete="off">`; for `number`, the same with `inputMode="decimal"`. Its `aria-label` is the field's label, it starts empty, and a `<span className="hint">` reading `Leave it blank to clear it.` follows it. No `required`, `min`, `max` or `pattern` attribute.
- **button**: a `<button type="button" className="secondary">` reading `Set field`, last. It is disabled while `disabled` is true, while no field is chosen, or while a `choice` field has no value chosen; a box may be blank. Pressing it calls `onSet(setChange(field, value))`: the option's value without `v:`, or the box's text.
- **reset**: choosing another field clears the value: no choice for a `choice` field, an empty box otherwise.

## Shape
```tsx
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
      {/* the value control, by field.kind */}
      <button type="button" className="secondary" disabled={disabled || field === undefined || value === null}
        onClick={() => { if (field !== undefined && value !== null) onSet(setChange(field, value)) }}>Set field</button>
    </span>
  )
}
```

## Out of scope
Which fields there are and what change a value makes (`setField.ts`); checking the value (`editTask` does, and the page shows its message).

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
