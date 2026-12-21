# planner CardSuggest.tsx

**File:** `src/planner/CardSuggest.tsx`
**Tests:** `tests/planner-CardSuggest.test.tsx`
**Depends on:** none

## Purpose
In a task's details, the "Draft a spec card with Gemini" button, and the card Gemini drafted, shown before it is added to the notes
("Planner: draft a spec card with Gemini from a task").

## Interface
```ts
export interface CardSuggestProps { card: string | null; busy: boolean; onAsk: () => void; onAccept: () => void; onDiscard: () => void }
export function CardSuggest(props: CardSuggestProps): JSX.Element
```

## Rules
- **ask**: with no card, a `<div className="card-suggest">` with a `secondary` button `Draft a spec card with Gemini` (`Asking Gemini…` and disabled while `busy`) calling `onAsk`, then `<p className="hint">` `Google is sent the same details as for "Suggest steps with Gemini". You see the card before it is added to the notes.`
- **offer**: with a card, `<section className="card-suggest" aria-label="Spec card from Gemini">`: `<h3>` `Gemini's draft card`, a `<pre>` of the card, `<p className="hint">` `Nothing changes until you add it. It goes at the end of the task's notes, under "## Spec card", where you can edit it.`, then a `<div className="bulk-buttons">` with `Add to the notes` (calls `onAccept`) and a `secondary` `Discard` (calls `onDiscard`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
