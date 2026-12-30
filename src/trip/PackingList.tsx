import { useState, type JSX } from 'react'
import type { PackingSource } from './packing.ts'
import { TodoList, type ListWords } from './TodoList.tsx'
import type { Todo } from './types.ts'

const WORDS: ListWords = {
  id: 'packing', heading: 'Packing list', add: 'New thing to pack', button: 'Add to the packing list',
  empty: 'Nothing on the list yet. Add things like a passport or a plug adaptor.',
}

export interface PackingListProps {
  items: Todo[]
  /** Trips whose list can be copied, the latest first. */
  sources: PackingSource[]
  onAdd: (title: string) => boolean
  onCopy: (fromTripId: string) => void
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

/** What to pack for the trip, with a way to start from another trip's list. */
export function PackingList({ items, sources, onAdd, onCopy, onToggle, onDelete }: PackingListProps): JSX.Element {
  const [said, setSaid] = useState('')
  const [picked, setPicked] = useState('')
  const from = sources.find((s) => s.trip.id === picked) ?? sources[0]
  const things = (count: number) => (count === 1 ? '1 thing' : count + ' things')
  const copy = (source: PackingSource) => {
    onCopy(source.trip.id)
    setSaid('Added ' + things(source.count) + ' from ' + source.trip.name + '.')
    // The button goes once there is nothing left to copy, so the focus must not stay on it.
    document.getElementById(WORDS.id + '-title')?.focus({ preventScroll: true })
  }
  return (
    <TodoList words={WORDS} todos={items} onAdd={onAdd} onToggle={onToggle} onDelete={onDelete}>
      {from !== undefined && (
        <div className="add-todo">
          <div className="field grow">
            <label htmlFor="packing-from">Copy from another trip</label>
            <select id="packing-from" value={from.trip.id} onChange={(e) => setPicked(e.target.value)}>
              {sources.map((s) => <option key={s.trip.id} value={s.trip.id}>{s.trip.name + ' (' + things(s.count) + ')'}</option>)}
            </select>
          </div>
          <button type="button" className="secondary" onClick={() => copy(from)}>Copy</button>
        </div>
      )}
      <p role="status" className="hint">{said}</p>
    </TodoList>
  )
}
