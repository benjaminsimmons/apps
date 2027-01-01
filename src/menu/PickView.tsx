import { useState, type JSX, type ReactNode } from 'react'
import { dayLabel } from '../shared/dates.ts'
import { mixLine } from './variety.ts'
import { showMeals } from './active.ts'
import { PickList } from './PickList.tsx'
import { inSeasonFirst, seasonOf, suits } from './season.ts'
import { SLOT_LABELS, SLOT_PLURALS, goodFor } from './slots.ts'
import type { DateString, Meal, Slot } from './types.ts'

export interface PickViewProps {
  /** Every live meal, already in order (`liveMeals`), active and inactive alike. */
  meals: Meal[]
  /** The meal of the day picked for; dinner when not given. */
  slot?: Slot
  /** Every meal of the day planned, with how many meals are picked for it. No tabs for fewer than two. */
  tabs?: { slot: Slot; count: number; limit?: number }[]
  /** The meal ids picked for it, once for each day. */
  picked: string[]
  /** The week's first day, or null when there is no week yet. */
  start: DateString | null
  today: DateString
  onToggle: (mealId: string) => void
  /** Has a picked meal on one more day (1) or one fewer (-1). */
  onDays: (mealId: string, step: -1 | 1) => void
  /** How many there is room for; seven when not given. */
  limit?: number
  /** Which week it is: 0 for this one. */
  plan?: number
  /** The row of weeks. */
  plans?: ReactNode
  /** The meals in other weeks, by id, with which one. */
  elsewhere?: Map<string, string>
  /** The saved weeks' own box. */
  children?: ReactNode
  /** Fills the empty places with a varied choice; true when meals were picked. */
  onFill: () => boolean
}

export function PickView(props: PickViewProps): JSX.Element {
  /** The week last filled, so the line about it goes when another is chosen. */
  const [filled, setFilled] = useState<number | null>(null)
  const { picked, slot = 'dinner', tabs = [], limit = 7, plan = 0 } = props
  const several = tabs.length > 1
  const active = showMeals(props.meals, 'active')
  const season = seasonOf(props.start ?? props.today)
  const meals = inSeasonFirst(active.filter((m) => goodFor(m).includes(slot) || picked.includes(m.id)), season)
  const chosen = picked.flatMap((id) => active.find((m) => m.id === id) ?? [])
  const count = chosen.length
  const mix = mixLine(chosen)
  const about = (several ? 'Pick the meals for each meal of the day' : 'Pick ' + limit + (limit === 1 ? ' meal' : ' meals')) + '. They are not tied to days: after shopping, record the best-before dates and the week is put in order.'

  if (props.meals.length === 0) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Pick meals</h1>
        <p className="subtitle">{about}</p>
        <p className="empty">No meals yet. <a href="#/menu/meals">Add some meals</a> first.</p>
      </section>
    )
  }

  if (active.length === 0) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Pick meals</h1>
        <p className="subtitle">{about}</p>
        <p className="empty">Every meal is inactive. <a href="#/menu/meals">Make some active</a> on the Meals page first.</p>
      </section>
    )
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Pick meals</h1>
      <p className="subtitle">{about}</p>
      {props.plans}
      
      {props.start !== null && <p>Week starting {dayLabel(props.start)}.</p>}
      {several && (
        <nav aria-label="Meal of the day">
          <ul className="slot-tabs">
            {tabs.map((t) => <li key={t.slot}><a href={'#/menu/pick?slot=' + t.slot} aria-current={t.slot === slot ? 'page' : undefined}>{SLOT_LABELS[t.slot]} <span>{t.count + ' of ' + (t.limit ?? 7)}</span></a></li>)}
          </ul>
        </nav>
      )}
      <p className="picked-count">{count} of {limit} {several ? SLOT_PLURALS[slot] + ' ' : ''}picked</p>
      {mix !== '' && <p className="week-mix">{mix}</p>}
      {count < limit && meals.length > 0 && (
        <div className="fill-week">
          <button type="button" aria-describedby="fill-hint" onClick={() => setFilled(props.onFill() ? plan : null)}>Pick a varied week</button>
          <p id="fill-hint" className="hint">Fills the empty places with a mix of main proteins and about two vegetarian, with what suits the season first, then favourites. Meals in the weeks beside it are left until last, and the ones already ticked stay.</p>
        </div>
      )}
      {props.children}
      {filled === plan && <p role="status">Meals picked. Untick any you do not want, and tick others in their place.</p>}
      
      {!meals.every((m) => suits(m, season)) && <p className="hint season-hint">{'Meals for ' + season + ' come first, and those better in another season are at the end.'}</p>}
      {meals.length === 0
        ? <p className="empty">{'No ' + SLOT_PLURALS[slot] + ' yet. Open a meal on the '}<a href="#/menu/meals">Meals page</a>{' and tick ' + SLOT_LABELS[slot] + ' under "Good for".'}</p>
        : <PickList meals={meals} picked={picked} limit={limit} elsewhere={props.elsewhere} onToggle={props.onToggle} onDays={props.onDays} />}
    </section>
  )
}
