/** Shows a cards document's short summary first, with the full text folded away until it is asked for
 * ("Planner: the cards approval page leads with a short summary, with the full cards folded away"). */
import { useState, type JSX, type ReactNode } from 'react'
import { cardsSummary, cardText, savedDataText, sizeText } from '../planner/cardsSummary.ts'

export interface CardsSummaryBoxProps {
  /** The cards document's whole text. */
  body: string
  /** True while the full text must stay open, such as while a comment on one of its lines is typed. */
  locked?: boolean
  /** The full text, as the page shows it. */
  children: ReactNode
}

/** The summary, then a button that shows or hides the full text. */
export function CardsSummaryBox({ body, locked = false, children }: CardsSummaryBoxProps): JSX.Element {
  const [open, setOpen] = useState(false)
  const s = cardsSummary(body)
  if (s.cards.length === 0) return <><p>This document gives no cards in the usual form, so it shows in full.</p>{children}</>
  return (
    <>
      <div role="group" aria-label="Summary of the cards">
        <p>{savedDataText(s)}</p>
        <ul aria-label="What each card does">{s.cards.map((c, i) => <li key={i}>{cardText(c)}</li>)}</ul>
        <p>{sizeText(s) + ' Approve answers the whole document, folded cards and tests included.'}</p>
        <button type="button" className="secondary" aria-expanded={open} disabled={locked} onClick={() => setOpen(!open)}>{open ? 'Hide the full cards and tests' : 'Show the full cards and tests'}</button>
      </div>
      {open && children}
    </>
  )
}
