import { useEffect, useRef, useState, type JSX } from 'react'
import { dayLabel } from '../shared/dates.ts'
import { SLOT_LABELS, freeText } from './slots.ts'
import { WeekFrame, type WeekFrameProps } from './WeekFrame.tsx'
import type { Slot } from './types.ts'
import type { PlanDay } from './views.ts'
import type { DayMeals } from './weekDays.ts'

export interface DaysViewProps extends WeekFrameProps {
  /** `weekDays(data)`. */
  days: DayMeals[]
  /** Swaps a meal, or a free day, whose id is `''`, with the one a day earlier or later at the same meal of the day; true when it moved. */
  onMove: (slot: Slot, mealId: string, step: -1 | 1, at: number) => boolean
}

const placeOf = (slot: Slot, at: number): string => slot + '-' + at

/** The week with several meals a day, each under its day. */
export function DaysView({ days, onMove, ...frame }: DaysViewProps): JSX.Element {
  /** The meal whose Earlier and Later show, by its place. */
  const [open, setOpen] = useState<string | null>(null)
  const [said, setSaid] = useState('')
  /** Set by a move, so the focus follows the meal to its new day. */
  const follow = useRef<{ place: string; step: -1 | 1 } | null>(null)
  useEffect(() => {
    const to = follow.current
    follow.current = null
    if (to === null) return
    const button = (step: number) => document.querySelector<HTMLButtonElement>('#' + to.place + (step === 1 ? '-later' : '-earlier'))
    const same = button(to.step)
    ;(same?.disabled === false ? same : button(-to.step))?.focus()
  }, [open])

  const move = (slot: Slot, plan: PlanDay | null, at: number, step: -1 | 1) => {
    if (!onMove(slot, plan?.meal.id ?? '', step, at)) return
    follow.current = { place: placeOf(slot, at + step), step }
    setOpen(placeOf(slot, at + step))
    setSaid((plan?.meal.name ?? freeText(slot)) + ' is now on ' + days[at + step].label + '.')
  }
  const row = (slot: Slot, plan: PlanDay | null, at: number): JSX.Element => {
    const place = placeOf(slot, at)
    /** `''` for a free day, and undefined where nothing is picked yet. */
    const mealAt = (i: number) => { const m = days[i]?.meals.find((d) => d.slot === slot); return m?.free === true ? '' : m?.plan?.meal.id }
    const stuck = (i: number) => mealAt(i) === undefined || mealAt(i) === mealAt(at)
    const name = (plan?.meal.name ?? freeText(slot)) + ', ' + days[at].label + ' ' + slot
    return (
      <>
        <span className="day-meal">
          {plan === null ? <span className="meal-name none">{freeText(slot)}</span> : <span className="meal-name"><a href={'#/menu/meal/' + encodeURIComponent(plan.meal.id)}>{plan.meal.name}</a></span>}
          {plan !== null && plan.useBy !== null && <span className="use-by">{'Best before ' + dayLabel(plan.useBy)}</span>}
          {plan?.late === true && <span className="late-note">Past its best-before by then</span>}
        </span>
        <span className="moves">
          <button type="button" className="secondary" aria-expanded={open === place} aria-label={'Move ' + name} onClick={() => setOpen(open === place ? null : place)}>Move</button>
        </span>
        {open === place && (
          <span className="day-moves">
            <button type="button" id={place + '-earlier'} className="secondary" aria-label={'Earlier: ' + name} disabled={stuck(at - 1)} onClick={() => move(slot, plan, at, -1)}>Earlier</button>
            <button type="button" id={place + '-later'} className="secondary" aria-label={'Later: ' + name} disabled={stuck(at + 1)} onClick={() => move(slot, plan, at, 1)}>Later</button>
          </span>
        )}
      </>
    )
  }

  return (
    <WeekFrame {...frame}>
      {days.length === 0 ? null : <>
        <p role="status" className="sr-only">{said}</p>
        {days.map((day, at) => (
          <section key={day.date} aria-labelledby={'day-' + at}>
            <h2 id={'day-' + at}>{day.label}</h2>
            <ul className="week-plan day-plan">
              {day.meals.map(({ slot, plan, free }) => (
                <li key={slot} className={plan?.late === true ? 'plan-day late' : 'plan-day'}>
                  <span className="day-label">{SLOT_LABELS[slot]}</span>
                  {plan === null && !free ? <span className="meal-name none"><a href={'#/menu/pick?slot=' + slot}>{'Pick a ' + slot}</a></span> : row(slot, plan, at)}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </>}
    </WeekFrame>
  )
}
