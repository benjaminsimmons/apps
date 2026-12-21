import { useState, type FormEvent, type JSX } from 'react'
import { dayLabel } from '../shared/dates.ts'
import type { DateString, Meal } from './types.ts'

export interface PickViewProps {
  /** Every live meal, already in order (`liveMeals`). */
  meals: Meal[]
  /** The week's picked meal ids. */
  picked: string[]
  /** The week's first day, or null when there is no week yet. */
  start: DateString | null
  today: DateString
  onToggle: (mealId: string) => void
  /** True when the new week was started. */
  onStartWeek: (start: DateString) => boolean
}

export function PickView(props: PickViewProps): JSX.Element {
  const [date, setDate] = useState(props.today)
  const [started, setStarted] = useState(false)
  const count = props.meals.filter((m) => props.picked.includes(m.id)).length
  const submit = (event: FormEvent) => {
    event.preventDefault()
    setStarted(props.onStartWeek(date))
  }

  if (props.meals.length === 0) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Pick meals</h1>
        <p className="subtitle">Pick seven meals for the week. They are not tied to days: after shopping, record the best-before dates and the week is put in order.</p>
        <p className="empty">No meals yet. <a href="#/menu/meals">Add some meals</a> first.</p>
      </section>
    )
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Pick meals</h1>
      <p className="subtitle">Pick seven meals for the week. They are not tied to days: after shopping, record the best-before dates and the week is put in order.</p>
      
      {props.start !== null && <p>Week starting {dayLabel(props.start)}.</p>}
      <p className="picked-count">{count} of 7 picked</p>
      
      <ul className="pick-list">
        {props.meals.map((m) => (
          <li key={m.id}>
            <input 
              type="checkbox" 
              id={'pick-' + m.id} 
              checked={props.picked.includes(m.id)} 
              onChange={() => props.onToggle(m.id)} 
            />
            <label htmlFor={'pick-' + m.id}>{m.name}{m.favourite === true && <> <span className="fav-mark">Favourite</span></>}</label>
          </li>
        ))}
      </ul>
      
      <details className="list-tools">
        <summary>Start a new week</summary>
        <form className="list-rename" onSubmit={submit}>
          <div className="field grow">
            <label htmlFor="week-start">First day</label>
            <input 
              id="week-start" 
              type="date" 
              value={date} 
              onChange={(e) => setDate(e.target.value)} 
            />
          </div>
          <button type="submit">Start new week</button>
        </form>
        <p>This clears the picked meals and the best-before dates.</p>
        {started && <p role="status">New week started.</p>}
      </details>
    </section>
  )
}
