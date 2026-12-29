import { ShareMark } from '../shared/ShareContext.tsx'
import { useState, type FormEvent, type JSX, type ReactNode } from 'react'
import type { Plan } from './types.ts'
import { planFacts } from './views.ts'

export interface PlansViewProps {
  /** Already in order (`livePlans`). */
  plans: Plan[]
  /** True when the plan was made (the page then opens it). */
  onAdd: (name: string) => boolean
  /** Shown last, after the list. */
  children?: ReactNode
}

export function PlansView(props: PlansViewProps): JSX.Element {
  const [name, setName] = useState('')
  
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (props.onAdd(name)) {
      setName('')
    }
  }
  
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Plans</h1>
      <p className="subtitle">A plan is a week of exercises. Plans in use show on the Today page.</p>
      <form className="add-plan" onSubmit={submit}>
        <div className="field grow">
          <label htmlFor="new-plan">New plan</label>
          <input id="new-plan" type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <button type="submit">Make plan</button>
      </form>
      {props.plans.length === 0 ? (
        <p className="empty">No plans yet. Make one above, or <a href="#/exercise/templates">start from a template</a>.</p>
      ) : (
        <ul className="plan-list">
          {props.plans.map((plan) => (
            <li key={plan.id}>
              <a href={'#/exercise/plans/' + encodeURIComponent(plan.id)}>
                <span className="name">{plan.name}</span><ShareMark id={plan.id} />
                {plan.active && <span className="in-use">In use</span>}
                <span className="count">{planFacts(plan)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {props.children}
    </section>
  )
}
