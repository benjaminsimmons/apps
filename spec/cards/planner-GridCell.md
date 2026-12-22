# planner GridCell.tsx

**File:** `src/planner/GridCell.tsx`
**Tests:** `tests/planner-GridCell.test.tsx`
**Depends on:** `src/planner/gridCells.ts`

## Purpose
One grid cell that changes its field in place ("Grid view should allow in place editing of data").

## Rules
- **controls**: `none` shows `text`; `check` a check box; `choice` a select of its options; `date` and `datetime` a `date` or `datetime-local` input; `text` and `number` a text box (`inputMode="decimal"` for numbers). Each has `aria-label` set to `label`.
- **save**: check boxes, selects and dates call `onSave` as soon as they change. A text box saves when it is left or Enter is pressed, only when its text differs from the saved value and from what it last sent; Escape puts the saved value back.
- **refused**: when `onSave` returns false the box goes back to the saved value. A value saved elsewhere replaces what the box holds.

## Out of scope
Showing why a change was refused, which Planner's message line does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'
import type { CellEditor } from './gridCells.ts'

export interface GridCellProps {
  editor: CellEditor
  /** The control's name for a screen reader, such as "Due date: Buy paint". */
  label: string
  /** What a cell that cannot be changed here shows. */
  text: string
  /** Saves the new value; false when it was refused, so the cell goes back to the saved value. */
  onSave: (value: string | boolean) => boolean
}

/** One grid cell that changes its field in place: text and numbers save when the box is left or Enter is pressed, Escape puts the saved value back; dates, drop-downs and check boxes save when changed. */
export function GridCell({ editor, label, text, onSave }: GridCellProps): JSX.Element {
  const saved = typeof editor.value === 'string' ? editor.value : ''
  const [typed, setTyped] = useState(saved)
  const [was, setWas] = useState(saved)
  // What was last sent, so leaving the box after Enter does not save the same text twice.
  const [sent, setSent] = useState<string | null>(null)
  // A value saved elsewhere, such as in Task details, replaces what the box holds.
  if (saved !== was) { setWas(saved); setTyped(saved); setSent(null) }
  const commit = () => {
    if (typed === saved || typed === sent) return
    if (onSave(typed)) setSent(typed)
    else setTyped(saved)
  }

  switch (editor.kind) {
    case 'none': return <>{text}</>
    case 'check':
      return <input type="checkbox" aria-label={label} checked={editor.value === true} onChange={(e) => { onSave(e.target.checked) }} />
    case 'choice':
      return (
        <select aria-label={label} value={saved} onChange={(e) => { onSave(e.target.value) }}>
          {editor.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )
    case 'date':
    case 'datetime':
      return <input type={editor.kind === 'date' ? 'date' : 'datetime-local'} aria-label={label} value={saved} onChange={(e) => { onSave(e.target.value) }} />
    default:
      return (
        <input type="text" inputMode={editor.kind === 'number' ? 'decimal' : undefined} aria-label={label} value={typed} autoComplete="off"
          onChange={(e) => setTyped(e.target.value)} onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); commit() }
            if (e.key === 'Escape') setTyped(saved)
          }} />
      )
  }
}
```
