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
