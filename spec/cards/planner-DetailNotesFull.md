# planner DetailNotesFull.tsx

**File:** `src/planner/DetailNotesFull.tsx`
**Tests:** `tests/planner-DetailNotesFull.test.tsx`
**Depends on:** nothing

## Purpose
A task's notes over the whole screen.

## Interface
```ts
export interface DetailNotesFullProps {
  notes: string
  onChange: (notes: string) => void
  onDone: () => void
}
export function DetailNotesFull({ notes, onChange, onDone }: DetailNotesFullProps): JSX.Element
```

## Rules
- **escape**: Escape and `Done` both call `onDone`, and Escape goes no further, so the panel behind stays open.

## Out of scope
Saving, which is in `DetailPanel.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'

export interface DetailNotesFullProps {
  notes: string
  onChange: (notes: string) => void
  onDone: () => void
}

/** A task's notes over the whole screen. */
export function DetailNotesFull({ notes, onChange, onDone }: DetailNotesFullProps): JSX.Element {
  return (
    <div className="notes-full" role="dialog" aria-label="Notes"
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onDone() } }}>
      <textarea aria-label="Notes, full screen" autoFocus value={notes} onChange={(e) => onChange(e.target.value)} />
      <button type="button" className="notes-done" onClick={onDone}>Done</button>
    </div>
  )
}
```
