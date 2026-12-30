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
  const [picked, setPicked] = useState('')
  const from = sources.find((s) => s.trip.id === picked) ?? sources[0]
  const things = (count: number) => (count === 1 ? '1 thing' : count + ' things')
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
          <button type="button" className="secondary" onClick={() => onCopy(from.trip.id)}>Copy</button>
        </div>
      )}
    </TodoList>
  )
}
