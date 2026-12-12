import { useState, type FormEvent, type JSX } from 'react'
import { MEASURES, MEASURE_LABELS, type ExerciseType, type Measure } from './types.ts'
import type { TypeInput } from './library.ts'

export interface TypesViewProps {
  /** The live types, in order (`liveTypes`). */
  types: ExerciseType[]
  /** How many live exercises use a type (`typeUses`). */
  usesOf: (typeId: string) => number
  /** True when the type was added. */
  onAdd: (input: TypeInput) => boolean
  onDelete: (typeId: string) => void
}

export function TypesView(props: TypesViewProps): JSX.Element {
  const [name, setName] = useState('')
  const [ticked, setTicked] = useState<Measure[]>([])
  
  const toggle = (m: Measure) => setTicked(ticked.includes(m) ? ticked.filter((t) => t !== m) : [...ticked, m])
  
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (props.onAdd({ name, measures: MEASURES.filter((m) => ticked.includes(m)) })) {
      setName('')
      setTicked([])
    }
  }
  
  const counts = (t: ExerciseType) => 
    MEASURES.filter((m) => t.measures.includes(m))
      .map((m) => MEASURE_LABELS[m].toLowerCase())
      .join(', ')
  
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Exercise types</h1>
      <p className="subtitle">A type says what you count for an exercise. Change these to suit any kind of plan.</p>
      
      <ul className="type-list">
        {props.types.length === 0 ? (
          <p className="empty">No types yet. Add one below.</p>
        ) : (
          props.types.map((type) => {
            const uses = props.usesOf(type.id)
            return (
              <li key={type.id}>
                <span className="name">{type.name}</span>
                <span className="count">{counts(type)}</span>
                {uses === 0 ? (
                  <button
                    type="button"
                    className="secondary"
                    aria-label={`Delete ${type.name}`}
                    onClick={() => props.onDelete(type.id)}
                  >
                    Delete
                  </button>
                ) : (
                  <span className="hint">
                    Used by {uses} exercise{uses === 1 ? '' : 's'}
                  </span>
                )}
              </li>
            )
          })
        )}
      </ul>
      
      <h2>Add a type</h2>
      <form className="type-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="type-name">Type name</label>
          <input id="type-name" type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        
        <fieldset className="type-measures">
          <legend>What it counts</legend>
          {MEASURES.map((m) => (
            <div key={m} className="check">
              <input
                type="checkbox"
                id={'type-measure-' + m}
                checked={ticked.includes(m)}
                onChange={() => toggle(m)}
              />
              <label htmlFor={'type-measure-' + m}>{MEASURE_LABELS[m]}</label>
            </div>
          ))}
        </fieldset>
        
        <button type="submit">Add type</button>
      </form>
    </section>
  )
}
