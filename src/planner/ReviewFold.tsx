/** A part of the review page that is folded away until it is asked for ("Planner: build reviews open as a short, structured page"). */
import { useState, type JSX, type ReactNode } from 'react'

export interface ReviewFoldProps {
  title: string
  /** True to start open, such as checks when one failed. */
  startOpen?: boolean
  /** True while it must stay as it is, such as while a comment inside it is typed. */
  locked?: boolean
  children: ReactNode
}

export function ReviewFold({ title, startOpen = false, locked = false, children }: ReviewFoldProps): JSX.Element {
  const [open, setOpen] = useState(startOpen)
  return (
    <section className="review-fold">
      <h2><button type="button" className="secondary" aria-expanded={open} disabled={locked} onClick={() => setOpen(!open)}><span aria-hidden="true">{open ? '▾' : '▸'}</span> {title}</button></h2>
      {open && <div className="review-fold-body">{children}</div>}
    </section>
  )
}
