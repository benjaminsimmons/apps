import { useState, type FormEvent, type JSX } from 'react'
import { dayLabel } from '../shared/dates.ts'
import { mixLine } from './variety.ts'
import { showMeals } from './active.ts'
import { inSeasonFirst, seasonOf, seasonsLine, suits } from './season.ts'
import type { DateString, Meal } from './types.ts'

export interface PickViewProps {
  /** Every live meal, already in order (`liveMeals`), active and inactive alike. */
  meals: Meal[]
  /** The week's picked meal ids. */
  picked: string[]
  /** The week's first day, or null when there is no week yet. */
  start: DateString | null
  today: DateString
  onToggle: (mealId: string) => void
  /** True when the new week was started. */
  onStartWeek: (start: DateString) => boolean
  /** Fills the empty places with a varied choice; true when meals were picked. */
  onFill: () => boolean
}

export function PickView(props: PickViewProps): JSX.Element {
  const [date, setDate] = useState(props.today)
  const [started, setStarted] = useState(false)
  const [filled, setFilled] = useState(false)
  const active = showMeals(props.meals, 'active')
  const season = seasonOf(props.start ?? props.today)
  const meals = inSeasonFirst(active, season)
  const chosen = meals.filter((m) => props.picked.includes(m.id))
  const count = chosen.length
  const mix = mixLine(chosen)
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

  if (meals.length === 0) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Pick meals</h1>
        <p className="subtitle">Pick seven meals for the week. They are not tied to days: after shopping, record the best-before dates and the week is put in order.</p>
        <p className="empty">Every meal is inactive. <a href="#/menu/meals">Make some active</a> on the Meals page first.</p>
      </section>
    )
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Pick meals</h1>
      <p className="subtitle">Pick seven meals for the week. They are not tied to days: after shopping, record the best-before dates and the week is put in order.</p>
      
      {props.start !== null && <p>Week starting {dayLabel(props.start)}.</p>}
      <p className="picked-count">{count} of 7 picked</p>
      {mix !== '' && <p className="week-mix">{mix}</p>}
      {count < 7 && (
        <div className="fill-week">
          <button type="button" aria-describedby="fill-hint" onClick={() => setFilled(props.onFill())}>Pick a varied week</button>
          <p id="fill-hint" className="hint">Fills the empty places with a mix of main proteins and about two vegetarian nights, with what suits the season first, then favourites. The meals already ticked stay.</p>
        </div>
      )}
      {filled && <p role="status">Meals picked. Untick any you do not want, and tick others in their place.</p>}
      
      {!meals.every((m) => suits(m, season)) && <p className="hint season-hint">{'Meals for ' + season + ' come first, and those better in another season are at the end.'}</p>}
      <ul className="pick-list">
        {meals.map((m) => (
          <li key={m.id}>
            <input 
              type="checkbox" 
              id={'pick-' + m.id} 
              checked={props.picked.includes(m.id)} 
              onChange={() => props.onToggle(m.id)} 
            />
            <label htmlFor={'pick-' + m.id}>{m.name}{m.favourite === true && <> <span className="fav-mark">Favourite</span></>}{seasonsLine(m) !== '' && <> <span className="hint">{seasonsLine(m)}</span></>}</label>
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
