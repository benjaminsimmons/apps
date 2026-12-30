import { useState, type FormEvent, type JSX } from 'react'
import { budgetText, type TripCosts } from './costs.ts'

export interface TripBudgetProps {
  costs: TripCosts
  /** True when the budget was saved; null takes it off. */
  onSave: (budget: number | null) => boolean
}

/** What the trip's bookings add up to, against its budget. */
export function TripBudget({ costs, onSave }: TripBudgetProps): JSX.Element {
  // Null until something is typed, so a budget changed on another device shows.
  const [text, setText] = useState<string | null>(null)
  const over = costs.budget !== null && costs.total > costs.budget
  const shown = text ?? String(costs.budget ?? '')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (onSave(shown.trim() === '' ? null : Number(shown))) setText(null)
  }
  return (
    <section className="trip-costs" aria-labelledby="costs-title">
      <h2 id="costs-title">Costs</h2>
      <p role="status" className={over ? 'over' : undefined}><strong>{budgetText(costs)}</strong></p>
      {costs.unpriced > 0 && <p className="hint">{costs.unpriced === 1 ? '1 booking has no cost yet.' : costs.unpriced + ' bookings have no cost yet.'}</p>}
      <form className="add-todo" onSubmit={submit}>
        <div className="field grow">
          <label htmlFor="trip-budget">Budget for the trip ($)</label>
          <input id="trip-budget" type="number" inputMode="decimal" min={0} step="0.01" value={shown} onChange={(e) => setText(e.target.value)} />
        </div>
        <button type="submit" className="secondary">Save budget</button>
      </form>
    </section>
  )
}
