import type { JSX } from 'react'
import { addDays, dayLabel } from '../shared/dates.ts'
import { WeekFrame, type WeekFrameProps } from './WeekFrame.tsx'
import { freeText } from './slots.ts'
import type { DateString, Slot } from './types.ts'
import type { PlanDay } from './views.ts'

export interface WeekViewProps extends WeekFrameProps {
  /** `planDays(data)`. */
  days: (PlanDay | null)[]
  /** How many meals the week has room for; seven when not given. */
  limit?: number
  /** The meal of the day planned; dinner when not given. */
  slot?: Slot
  /** The week's first day, for the days with no meal. */
  start?: DateString
  /** `at` is the day's place in `days`; the id is `''` for a free day. */
  onMove: (mealId: string, step: -1 | 1, at: number) => void
}

/** The week with one meal a day. */
export function WeekView({ days, limit = 7, slot = 'dinner', start = '', onMove, ...frame }: WeekViewProps): JSX.Element {
  // Swapping two days of the same meal would change nothing.
  const same = (i: number, j: number) => days[j] === undefined || days[i]?.meal.id === days[j]?.meal.id
  const picked = days.filter((d) => d !== null).length
  const moves = (id: string, name: string, i: number) => (
    <span className="moves">
      <button type="button" className="secondary" aria-label={'Move ' + name + ' earlier'} disabled={same(i, i - 1)} onClick={() => onMove(id, -1, i)}>Earlier</button>
      <button type="button" className="secondary" aria-label={'Move ' + name + ' later'} disabled={same(i, i + 1)} onClick={() => onMove(id, 1, i)}>Later</button>
    </span>
  )
  return (
    <WeekFrame {...frame}>
      {days.length === 0 ? null : <>
        {picked < limit && (
          <p>{picked} of {limit} {limit === 1 ? 'meal' : 'meals'} picked. <a href="#/menu/pick">Pick more</a></p>
        )}
        <ol className="week-plan">
          {days.map((d, i) => d === null ? (
            <li key={'free ' + days.slice(0, i).filter((o) => o === null).length} className="plan-day">
              <span className="day-label">{dayLabel(addDays(start, i))}</span>
              <span className="meal-name none">{freeText(slot)}</span>
              {moves('', freeText(slot).toLowerCase() + ' on ' + dayLabel(addDays(start, i)), i)}
            </li>
          ) : (
            <li key={d.meal.id + ' ' + days.slice(0, i).filter((o) => o?.meal.id === d.meal.id).length} className={d.late ? 'plan-day late' : 'plan-day'}>
              <span className="day-label">{d.label}</span>
              <span className="meal-name"><a href={'#/menu/meal/' + encodeURIComponent(d.meal.id)}>{d.meal.name}</a></span>
              {d.useBy !== null && <span className="use-by">{'Best before ' + dayLabel(d.useBy)}</span>}
              {d.late && <span className="late-note">Past its best-before by then</span>}
              {moves(d.meal.id, d.meal.name, i)}
            </li>
          ))}
        </ol>
      </>}
    </WeekFrame>
  )
}
