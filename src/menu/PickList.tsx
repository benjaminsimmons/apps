import type { JSX } from 'react'
import { seasonsLine } from './season.ts'
import type { Meal } from './types.ts'

export interface PickListProps {
  /** The meals to choose from, in order. */
  meals: Meal[]
  /** The picked meals' ids, once for each day. */
  picked: string[]
  /** How many there is room for. */
  limit: number
  /** The meals in other weeks, by id, with which one, such as `this week`. */
  elsewhere?: Map<string, string>
  onToggle: (mealId: string) => void
  /** Has a picked meal on one more day (1) or one fewer (-1). */
  onDays: (mealId: string, step: -1 | 1) => void
}

/** The meals to tick for the week, each with how many days it is on. */
export function PickList({ meals, picked, limit, elsewhere, onToggle, onDays }: PickListProps): JSX.Element {
  // The day buttons are only marked as off, not disabled, so the one just pressed keeps the focus.
  const full = picked.length >= limit
  return (
    <ul className="pick-list">
      {meals.map((m) => {
        const days = picked.filter((id) => id === m.id).length
        return (
          <li key={m.id}>
            <input
              type="checkbox"
              id={'pick-' + m.id}
              checked={days > 0}
              onChange={() => onToggle(m.id)}
            />
            <label htmlFor={'pick-' + m.id}>{m.name}{m.favourite === true && <> <span className="fav-mark">Favourite</span></>}{seasonsLine(m) !== '' && <> <span className="hint">{seasonsLine(m)}</span></>}{elsewhere?.has(m.id) === true && <> <span className="hint">{'Also ' + elsewhere.get(m.id)}</span></>}</label>
            {days > 0 && (
              <span className="pick-days" role="group" aria-label={'Days for ' + m.name}>
                <button type="button" className="secondary" aria-label={'One day fewer: ' + m.name} aria-disabled={days === 1} onClick={() => { if (days > 1) onDays(m.id, -1) }}>−</button>
                <span aria-live="polite">{days === 1 ? '1 day' : days + ' days'}</span>
                <button type="button" className="secondary" aria-label={'One more day: ' + m.name} aria-disabled={full} onClick={() => { if (!full) onDays(m.id, 1) }}>+</button>
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
