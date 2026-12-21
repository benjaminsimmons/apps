import type { JSX } from 'react'
import type { NotesSuggestion } from './suggestNotes.ts'

export interface NotesSuggestProps {
  /** Gemini's notes and steps waiting to be added, or null to show the button. */
  suggestion: NotesSuggestion | null
  /** True while Gemini is answering. */
  busy: boolean
  onAsk: () => void
  onAccept: () => void
  onDiscard: () => void
}

/** The "Write notes and steps with Gemini" button, and what Gemini wrote, shown before anything is added. */
export function NotesSuggest(props: NotesSuggestProps): JSX.Element {
  const { suggestion } = props
  if (suggestion === null) {
    return (
      <div className="notes-suggest">
        <button type="button" className="secondary" disabled={props.busy} onClick={props.onAsk}>
          {props.busy ? 'Asking Gemini…' : 'Write notes and steps with Gemini'}
        </button>
        <p className="hint">Google is sent the task's name, list, notes, "Done when", due date, priority, Focus plan and its goal, size and steps. You see what Gemini writes before anything is added.</p>
      </div>
    )
  }
  const hasNotes = suggestion.notes !== ''
  const hasSteps = suggestion.steps.length > 0
  const what = hasNotes && hasSteps ? 'notes and steps' : hasNotes ? 'notes' : 'steps'
  return (
    <section className="notes-suggest" aria-label="Notes and steps from Gemini">
      <h3>Gemini suggests</h3>
      {hasNotes && (
        <>
          <h4>Suggested notes</h4>
          <div className="suggested-notes">
            {suggestion.notes.split('\n').filter((line) => line.trim() !== '').map((line, index) => <p key={index}>{line}</p>)}
          </div>
        </>
      )}
      {hasSteps && (
        <>
          <h4>Suggested steps</h4>
          <ol>
            {suggestion.steps.map((step, index) => <li key={index}>{step}</li>)}
          </ol>
        </>
      )}
      <p className="hint">Nothing changes until you add them. The notes go after the task's own notes, and the steps after its steps.</p>
      <div className="bulk-buttons">
        <button type="button" onClick={props.onAccept}>{'Add these ' + what}</button>
        <button type="button" className="secondary" onClick={props.onDiscard}>Discard</button>
      </div>
    </section>
  )
}
