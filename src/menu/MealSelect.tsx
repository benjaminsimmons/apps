import { useState, type JSX } from 'react'
import { isActive } from './active.ts'
import type { Meal } from './types.ts'

export interface MealSelectProps {
  /** The meals on show, already filtered and in order. */
  meals: Meal[]
  /** Deletes the meals with these ids; true when it worked. */
  onDelete: (ids: string[]) => boolean
  /** Makes the meals with these ids active (true) or inactive (false); true when it worked. */
  onSetActive: (ids: string[], active: boolean) => boolean
  /** Leaves ticking, back to the plain meal list. */
  onDone: () => void
}

const mealsLabel = (n: number): string => (n === 1 ? '1 meal' : String(n) + ' meals')

/** The meal list with a tick box on each meal, to make several inactive, active or deleted at once. */
export function MealSelect(props: MealSelectProps): JSX.Element {
  const [tickedIds, setTickedIds] = useState<string[]>([])
  const [confirming, setConfirming] = useState(false)
  const [done, setDone] = useState('')
  const ticked = props.meals.filter((m) => tickedIds.includes(m.id))
  const toDeactivate = ticked.filter((m) => isActive(m))
  const toActivate = ticked.filter((m) => !isActive(m))
  const toggle = (id: string) => setTickedIds(tickedIds.includes(id) ? tickedIds.filter((t) => t !== id) : [...tickedIds, id])
  const finish = (message: string) => { setTickedIds([]); setConfirming(false); setDone(message) }
  const change = (list: Meal[], active: boolean) => {
    if (props.onSetActive(list.map((m) => m.id), active)) finish(mealsLabel(list.length) + (active ? ' made active.' : ' made inactive.'))
  }
  const remove = () => {
    if (props.onDelete(ticked.map((m) => m.id))) finish(mealsLabel(ticked.length) + ' deleted.')
  }
  return (
    <>
      <div className="choices">
        <button type="button" className="secondary" onClick={() => setTickedIds(props.meals.map((m) => m.id))}>Select all</button>
        <button type="button" className="secondary" onClick={() => setTickedIds([])}>Select none</button>
        <button type="button" onClick={() => props.onDone()}>Done</button>
      </div>
      <p className="picked-count">{ticked.length} of {props.meals.length} ticked</p>
      {ticked.length > 0 && (
        <div className="choices">
          {toDeactivate.length > 0 && <button type="button" className="secondary" onClick={() => change(toDeactivate, false)}>Make inactive</button>}
          {toActivate.length > 0 && <button type="button" className="secondary" onClick={() => change(toActivate, true)}>Make active</button>}
          <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete</button>
        </div>
      )}
      {confirming && ticked.length > 0 && (
        <div className="confirm">
          <p>Delete {mealsLabel(ticked.length)}? {ticked.length === 1 ? 'It is' : 'They are'} also taken out of this week.</p>
          <button type="button" className="danger" onClick={remove}>Yes, delete {mealsLabel(ticked.length)}</button>
          <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep them</button>
        </div>
      )}
      {done !== '' && <p role="status">{done}</p>}
      <ul className="pick-list">
        {props.meals.map((m) => (
          <li key={m.id}>
            <input type="checkbox" id={'select-' + m.id} checked={tickedIds.includes(m.id)} onChange={() => toggle(m.id)} />
            <label htmlFor={'select-' + m.id}>{m.name}{!isActive(m) && <> <span className="hint">Inactive</span></>}</label>
          </li>
        ))}
      </ul>
    </>
  )
}
