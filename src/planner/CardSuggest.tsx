import type { JSX } from 'react'

export interface CardSuggestProps {
  /** Gemini's draft card waiting to be added, or null to show the button. */
  card: string | null
  /** True while Gemini is answering. */
  busy: boolean
  onAsk: () => void
  onAccept: () => void
  onDiscard: () => void
}

/** The "Draft a spec card with Gemini" button, and the card Gemini drafted, shown before it is added to the notes. */
export function CardSuggest(props: CardSuggestProps): JSX.Element {
  if (props.card === null) {
    return (
      <div className="card-suggest">
        <button type="button" className="secondary" disabled={props.busy} onClick={props.onAsk}>
          {props.busy ? 'Asking Gemini…' : 'Draft a spec card with Gemini'}
        </button>
        <p className="hint">Google is sent the same details as for "Suggest steps with Gemini". You see the card before it is added to the notes.</p>
      </div>
    )
  }
  return (
    <section className="card-suggest" aria-label="Spec card from Gemini">
      <h3>Gemini's draft card</h3>
      <pre>{props.card}</pre>
      <p className="hint">Nothing changes until you add it. It goes at the end of the task's notes, under "## Spec card", where you can edit it.</p>
      <div className="bulk-buttons">
        <button type="button" onClick={props.onAccept}>Add to the notes</button>
        <button type="button" className="secondary" onClick={props.onDiscard}>Discard</button>
      </div>
    </section>
  )
}
