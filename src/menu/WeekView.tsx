import type { JSX } from 'react'
import { dayLabel } from '../shared/dates.ts'
import { WeekFrame, type WeekFrameProps } from './WeekFrame.tsx'
import type { PlanDay } from './views.ts'

export interface WeekViewProps extends WeekFrameProps {
  /** `planDays(data)`. */
  days: PlanDay[]
  /** `at` is the day's place in `days`. */
  onMove: (mealId: string, step: -1 | 1, at: number) => void
}

/** The week with one meal a day. */
export function WeekView({ days, onMove, ...frame }: WeekViewProps): JSX.Element {
  // Swapping two days of the same meal would change nothing.
  const same = (i: number, j: number) => days[j] === undefined || days[i].meal.id === days[j].meal.id
  return (
    <WeekFrame {...frame}>
      {days.length === 0 ? null : <>
        {days.length < 7 && (
          <p>{days.length} of 7 meals picked. <a href="#/menu/pick">Pick more</a></p>
        )}
        <ol className="week-plan">
          {days.map((d, i) => (
            <li key={d.meal.id + ' ' + days.slice(0, i).filter((o) => o.meal.id === d.meal.id).length} className={d.late ? 'plan-day late' : 'plan-day'}>
              <span className="day-label">{d.label}</span>
              <span className="meal-name"><a href={'#/menu/meal/' + encodeURIComponent(d.meal.id)}>{d.meal.name}</a></span>
              {d.useBy !== null && <span className="use-by">{'Best before ' + dayLabel(d.useBy)}</span>}
              {d.late && <span className="late-note">Past its best-before by then</span>}
              <span className="moves">
                <button type="button" className="secondary" aria-label={'Move ' + d.meal.name + ' earlier'} disabled={same(i, i - 1)} onClick={() => onMove(d.meal.id, -1, i)}>Earlier</button>
                <button type="button" className="secondary" aria-label={'Move ' + d.meal.name + ' later'} disabled={same(i, i + 1)} onClick={() => onMove(d.meal.id, 1, i)}>Later</button>
              </span>
            </li>
          ))}
        </ol>
      </>}
    </WeekFrame>
  )
}
