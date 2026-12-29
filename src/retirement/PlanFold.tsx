import { useState, type JSX, type ReactNode } from 'react'

export interface PlanFoldProps {
  title: string
  /** Whether it starts open: true for a scenario that uses it. After that it stays as the person leaves it. */
  used: boolean
  children: ReactNode
}

/** An optional part of the plan, folded away until it is wanted. */
export function PlanFold({ title, used, children }: PlanFoldProps): JSX.Element {
  const [open] = useState(used)
  return (
    <details className="list-tools" open={open}>
      <summary>{title}</summary>
      {children}
    </details>
  )
}
