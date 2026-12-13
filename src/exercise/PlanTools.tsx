import { useState, type FormEvent, type JSX } from 'react'
import type { Plan } from './types.ts'

export interface PlanToolsProps {
  plan: Plan
  /** True when the new name was saved. */
  onRename: (name: string) => boolean
  onCopy: () => void
  onDelete: () => void
}

export function PlanTools(props: PlanToolsProps): JSX.Element {
  const [name, setName] = useState(props.plan.name)
  const [saved, setSaved] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const rename = (event: FormEvent) => {
    event.preventDefault()
    setSaved(props.onRename(name))
  }

  return (
    <details className="list-tools">
      <summary>Plan options</summary>
      <form className="list-rename" onSubmit={rename}>
        <div className="field grow">
          <label htmlFor="plan-name">Plan name</label>
          <input id="plan-name" type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <button type="submit">Save name</button>
      </form>
      {saved && <p role="status">Name saved.</p>}
      <div className="choices">
        <button type="button" className="secondary" onClick={props.onCopy}>Copy this plan</button>
      </div>
      <div className="list-delete">
        {confirming ? (
          <>
            <p>Delete this plan? Your logged sets are kept.</p>
            <button type="button" className="danger" onClick={props.onDelete}>Yes, delete this plan</button>
            <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete plan</button>
        )}
      </div>
    </details>
  )
}
