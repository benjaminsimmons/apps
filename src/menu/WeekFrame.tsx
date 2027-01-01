import type { JSX, ReactNode } from 'react'
import { ofWeek } from './plans.ts'

export interface WeekFrameProps {
  /** True when any best-before date is recorded this week. */
  hasDates: boolean
  /** False when none of the week's food has its date checked. */
  datesToCheck?: boolean
  /** True when the order was changed by hand. */
  byHand: boolean
  onSort: () => void
  /** What the plan is called; This week when not given. */
  title?: string
  /** The plan inside a sentence, `planPhrase`; `this week` when not given. */
  week?: string
  /** The row of plans, under the heading. */
  plans?: ReactNode
  /** What goes at the end, such as starting the next week. */
  after?: ReactNode
}

/** What This week says around its days, whichever way they are shown. No `children` when nothing is picked. */
export function WeekFrame(props: WeekFrameProps & { children: ReactNode }): JSX.Element {
  const { hasDates, datesToCheck = true, byHand, onSort, title = 'This week', week = 'this week', children } = props
  return (
    <section className="week" aria-labelledby="view-title">
      <h1 id="view-title">{title}</h1>
      {props.plans}
      {children === null ? (
        <>
          <p className="empty">No meals picked yet.</p>
          <p><a href="#/menu/pick">{'Pick ' + ofWeek(week, 'meals')}</a></p>
        </>
      ) : (
        <>
          <p className="subtitle">{byHand ? 'In the order you set.' : 'Meals with the soonest best-before dates come first.'}</p>
          {!hasDates && datesToCheck && (
            <p>No best-before dates yet. <a href="#/menu/dates">Record them after shopping</a>.</p>
          )}
          {children}
          <button type="button" onClick={onSort}>Sort by best-before dates</button>
        </>
      )}
      {props.after}
    </section>
  )
}
