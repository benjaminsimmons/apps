# planner CardsSummaryBox.tsx

**File:** `src/planner/CardsSummaryBox.tsx`
**Tests:** `tests/planner-CardsSummaryBox.test.tsx`
**Depends on:** `src/planner/cardsSummary.ts`

## Purpose
Shows a cards document's short summary first, with the full text folded away until it is asked for ("Planner: the cards approval page leads with a short summary, with the full cards folded away").

## Interface
```tsx
import type { JSX, ReactNode } from 'react'
export interface CardsSummaryBoxProps {
  /** The cards document's whole text. */
  body: string
  /** True while the full text must stay open, such as while a comment on one of its lines is typed. */
  locked?: boolean
  /** The full text, as the page shows it. */
  children: ReactNode
}
export function CardsSummaryBox({ body, locked = false, children }: CardsSummaryBoxProps): JSX.Element
```

## Rules
- **summary**: a `<div role="group" aria-label="Summary of the cards">` holds three things, in this order:
  - a `<p>` with `savedDataText(cardsSummary(body))`;
  - a `<ul aria-label="What each card does">` with one `<li>` per card, reading `cardText(card)`;
  - a `<p>` reading `sizeText(...)`, a space, then `Approve answers the whole document, folded cards and tests included.`
- **fold**: inside the group, after those three, a button with class `secondary`. It reads `Show the full cards and tests`, with `aria-expanded="false"`, and the children are not rendered. Pressing it renders the children after the group, and the button then reads `Hide the full cards and tests` with `aria-expanded="true"`. Pressing it again hides them.
- **locked**: when `locked` is true, the button is disabled, so the full text cannot be hidden while a comment is open.
- **no-cards**: when `cardsSummary(body).cards` is empty, it shows only `<p>This document gives no cards in the usual form, so it shows in full.</p>` and the children, with no group and no button.

## Shape
```tsx
const s = cardsSummary(body)
const [open, setOpen] = useState(false)
if (s.cards.length === 0) return <><p>This document gives no cards in the usual form, so it shows in full.</p>{children}</>
return (
  <>
    <div role="group" aria-label="Summary of the cards">
      <p>{savedDataText(s)}</p>
      <ul aria-label="What each card does">{s.cards.map((c, i) => <li key={i}>{cardText(c)}</li>)}</ul>
      <p>{sizeText(s)} Approve answers the whole document, folded cards and tests included.</p>
      <button type="button" className="secondary" aria-expanded={open} disabled={locked} onClick={() => setOpen(!open)}>{open ? 'Hide the full cards and tests' : 'Show the full cards and tests'}</button>
    </div>
    {open && children}
  </>
)
```
Call `useState` before the early return: hooks always run in the same order.

## Out of scope
The approve and send back buttons, which stay on the pages that use this box.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Shows a cards document's short summary first, with the full text folded away until it is asked for
 * ("Planner: the cards approval page leads with a short summary, with the full cards folded away"). */
import { useState, type JSX, type ReactNode } from 'react'
import { cardsSummary, cardText, savedDataText, sizeText } from './cardsSummary.ts'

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
```
