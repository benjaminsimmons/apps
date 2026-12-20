import type { JSX } from 'react'
import type { DetailFieldsProps } from './detailDraft.ts'

export interface DetailNotesFieldsProps extends DetailFieldsProps {
  /** Opens the notes over the whole screen. */
  onFull: () => void
}

/** The Notes and Done when fields of the Task details panel. */
export function DetailNotesFields({ draft, set, show, onFull }: DetailNotesFieldsProps): JSX.Element {
  return (
    <>
      {show('notes') && (
        <>
          <label htmlFor="detail-notes">Notes</label>
          <textarea
            id="detail-notes"
            className="notes-box"
            rows={Math.min(20, Math.max(3, draft.notes.split('\n').length + 1))}
            value={draft.notes}
            onChange={(e) => set({ notes: e.target.value })}
          />
          <button type="button" className="secondary notes-open" onClick={onFull}>Open notes full screen</button>
        </>
      )}

      {show('doneWhen') && (
        <>
          <label htmlFor="detail-done-when">Done when</label>
          <input
            id="detail-done-when"
            type="text"
            value={draft.doneWhen}
            onChange={(e) => set({ doneWhen: e.target.value })}
          />
        </>
      )}
    </>
  )
}
