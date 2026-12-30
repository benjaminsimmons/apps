import type { JSX } from 'react'
import { dayLabel } from '../shared/dates.ts'
import type { PlanDay } from './views.ts'

export interface WeekViewProps {
  /** `planDays(data)`. */
  days: PlanDay[]
  /** True when any best-before date is recorded this week. */
  hasDates: boolean
  /** False when none of the week's food has its date checked. */
  datesToCheck?: boolean
  /** True when the order was changed by hand. */
  byHand: boolean
  onMove: (mealId: string, step: -1 | 1) => void
  onSort: () => void
}

export function WeekView(props: WeekViewProps): JSX.Element {
  const { days, hasDates, datesToCheck = true, byHand, onMove, onSort } = props
  
  if (days.length === 0) {
    return (
      <section className="week" aria-labelledby="view-title">
        <h1 id="view-title">This week</h1>
        <p className="empty">No meals picked yet.</p>
        <p><a href="#/menu/pick">Pick this week's meals</a></p>
      </section>
    )
  }
  
  return (
    <section className="week" aria-labelledby="view-title">
      <h1 id="view-title">This week</h1>
      
      <p className="subtitle">{byHand ? 'In the order you set.' : 'Meals with the soonest best-before dates come first.'}</p>
      
      {days.length < 7 && (
        <p>{days.length} of 7 meals picked. <a href="#/menu/pick">Pick more</a></p>
      )}
      
      {!hasDates && datesToCheck && (
        <p>No best-before dates yet. <a href="#/menu/dates">Record them after shopping</a>.</p>
      )}
      
      <ol className="week-plan">
        {days.map((d, i) => (
          <li key={d.meal.id} className={d.late ? 'plan-day late' : 'plan-day'}>
            <span className="day-label">{d.label}</span>
            <span className="meal-name"><a href={'#/menu/meal/' + encodeURIComponent(d.meal.id)}>{d.meal.name}</a></span>
            {d.useBy !== null && <span className="use-by">{'Best before ' + dayLabel(d.useBy)}</span>}
            {d.late && <span className="late-note">Past its best-before by then</span>}
            <span className="moves">
              <button 
                type="button" 
                className="secondary" 
                aria-label={'Move ' + d.meal.name + ' earlier'} 
                disabled={i === 0} 
                onClick={() => onMove(d.meal.id, -1)}
              >
                Earlier
              </button>
              <button 
                type="button" 
                className="secondary" 
                aria-label={'Move ' + d.meal.name + ' later'} 
                disabled={i === days.length - 1} 
                onClick={() => onMove(d.meal.id, 1)}
              >
                Later
              </button>
            </span>
          </li>
        ))}
      </ol>
      
      <button type="button" onClick={onSort}>Sort by best-before dates</button>
    </section>
  )
}
