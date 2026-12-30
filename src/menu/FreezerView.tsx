import { useState, type JSX, type ReactNode } from 'react'
import { ShareMark } from '../shared/ShareContext.tsx'
import { FreezerForm } from './FreezerForm.tsx'
import { NEW_ITEM, type FreezerInput } from './freezer.ts'
import type { FreezerRow } from './freezerRows.ts'
import type { DateString } from './types.ts'

export interface FreezerViewProps {
  snacks: FreezerRow[]
  desserts: FreezerRow[]
  /** True when it was added. */
  onAdd: (input: FreezerInput) => boolean
  onTake: (id: string) => boolean
  onPutBack: (id: string, made: DateString) => void
  onPlan: (id: string) => void
  onCancel: (id: string) => void
  /** Gemini's ideas. */
  ideas?: ReactNode
}

/** What is in the freezer, ready whenever it is wanted, and what to make more of. */
export function FreezerView(props: FreezerViewProps): JSX.Element {
  const [taken, setTaken] = useState<{ id: string; name: string; made: DateString } | null>(null)
  const take = (row: FreezerRow) => {
    if (row.oldest !== null && props.onTake(row.id)) setTaken({ id: row.id, name: row.name, made: row.oldest })
  }
  const list = (heading: string, rows: FreezerRow[]) => rows.length > 0 && (
    <>
      <h2>{heading}</h2>
      <ul className="ingredients">
        {rows.map((r) => (
          <li key={r.id}>
            <span className="name"><a href={'#/menu/freezer-item/' + encodeURIComponent(r.id)}>{r.name}</a><ShareMark id={r.id} /></span>
            <span className="facts">{r.facts}</span>
            {r.warning !== '' && <span className="late-note">{r.warning}</span>}
            <button type="button" className="secondary" aria-label={'Take one: ' + r.name} disabled={r.oldest === null} onClick={() => take(r)}>Take one</button>
            {r.planned
              ? <button type="button" className="secondary" aria-label={'Cancel the batch: ' + r.name} onClick={() => props.onCancel(r.id)}>Cancel the batch</button>
              : <button type="button" className="secondary" aria-label={'Plan a batch: ' + r.name} onClick={() => props.onPlan(r.id)}>Plan a batch</button>}
          </li>
        ))}
      </ul>
    </>
  )
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Freezer snacks</h1>
      <p className="subtitle">Snacks and desserts you make at home and freeze, so there is always something ready. "Plan a batch" puts what it needs on the <a href="#/menu/shopping">Shopping list</a>. Once it is made, press its name and fill in "I made a batch".</p>
      {taken !== null && (
        <p role="status">{'Took one out: ' + taken.name + '. '}
          <button type="button" className="secondary" onClick={() => { props.onPutBack(taken.id, taken.made); setTaken(null) }}>Put it back</button>
        </p>
      )}
      {props.snacks.length + props.desserts.length === 0 && <p className="empty">Nothing here yet. Add your first snack or dessert below.</p>}
      {list('Snacks', props.snacks)}
      {list('Desserts', props.desserts)}
      <h2>Add a snack or dessert</h2>
      <FreezerForm idPrefix="new-freezer" start={NEW_ITEM} submitLabel="Add it" onSave={props.onAdd} />
      {props.ideas}
    </section>
  )
}
