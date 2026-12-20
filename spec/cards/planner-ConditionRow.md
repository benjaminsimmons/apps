# planner ConditionRow.tsx

**File:** `src/planner/ConditionRow.tsx`
**Tests:** none
**Depends on:** `src/planner/types.ts`, `src/planner/query.ts`, `src/planner/searchDraft.ts`

## Purpose
One condition of an advanced search. Tested through `AdvancedSearchView`.

## Rules
- **row**: the Field drop-down, then what the field must hold, then Move up, Move down and Remove, then the problem, if any.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { HTMLAttributes, JSX } from 'react'
import type { Condition } from './types.ts'
import type { SearchField } from './query.ts'
import { newCondition } from './searchDraft.ts'

export interface ConditionRowProps {
  condition: Condition
  fields: SearchField[]
  /** What is wrong with the condition, shown beside it, or null. */
  problem: string | null
  canUp: boolean
  canDown: boolean
  /** The drag handlers and class for the row. */
  drag: HTMLAttributes<HTMLLIElement>
  onChange: (c: Condition) => void
  onRemove: () => void
  onUp: () => void
  onDown: () => void
}

/** One condition of an advanced search: the field, then what it must hold. */
export function ConditionRow(props: ConditionRowProps): JSX.Element {
  const { condition: c, onChange } = props
  const field = props.fields.find((f) => f.key === c.field)
  const label = field?.label ?? 'Deleted field'
  const set = (part: Partial<Condition>) => onChange({ ...c, ...part })
  const between = (type: string) => (
    <>
      <span>between</span>
      <input type={type} inputMode={type === 'text' ? 'decimal' : undefined} aria-label={label + ' from'} value={c.from ?? ''} onChange={(e) => set({ from: e.target.value })} />
      <span>and</span>
      <input type={type} inputMode={type === 'text' ? 'decimal' : undefined} aria-label={label + ' to'} value={c.to ?? ''} onChange={(e) => set({ to: e.target.value })} />
    </>
  )
  let test: JSX.Element | null = null
  if (field?.kind === 'text') test = (
    <><span>contains</span><input type="text" autoComplete="off" aria-label={label + ' contains'} value={c.text ?? ''} onChange={(e) => set({ text: e.target.value })} /></>
  )
  else if (field?.kind === 'date') test = between('date')
  else if (field?.kind === 'number') test = between('text')
  else if (field?.kind === 'choice') test = (
    <fieldset className="choices">
      <legend>{label} is any of</legend>
      {(field.options ?? []).map((o) => (
        <label key={o.value} className="check">
          <input type="checkbox" checked={(c.values ?? []).includes(o.value)}
            onChange={(e) => set({ values: e.target.checked ? [...(c.values ?? []), o.value] : (c.values ?? []).filter((v) => v !== o.value) })} />
          {o.label}
        </label>
      ))}
    </fieldset>
  )
  else if (field?.kind === 'check') test = (
    <><span>is</span>
      <select aria-label={label + ' is'} value={c.yes === false ? 'no' : 'yes'} onChange={(e) => set({ yes: e.target.value === 'yes' })}>
        <option value="yes">Yes</option><option value="no">No</option>
      </select></>
  )
  return (
    <li {...props.drag} data-condition={c.id}>
      <select aria-label="Field" value={c.field} onChange={(e) => {
        const next = props.fields.find((f) => f.key === e.target.value)
        if (next !== undefined) onChange(newCondition(next, c.id))
      }}>
        {field === undefined && <option value={c.field}>Deleted field</option>}
        {props.fields.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
      </select>
      {test}
      {props.canUp && <button type="button" className="secondary" aria-label={'Move up: ' + label} onClick={props.onUp}>↑</button>}
      {props.canDown && <button type="button" className="secondary" aria-label={'Move down: ' + label} onClick={props.onDown}>↓</button>}
      <button type="button" className="secondary" aria-label={'Remove: ' + label} onClick={props.onRemove}>Remove</button>
      {props.problem !== null && <p className="field-error" role="alert">{props.problem}</p>}
    </li>
  )
}
```
