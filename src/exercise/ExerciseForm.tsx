import { useState, type FormEvent, type JSX } from 'react'
import type { ExerciseType } from './types.ts'
import type { ExerciseInput } from './library.ts'

export interface ExerciseFormProps {
  /** Starts every field id, so two forms on one page never share ids. Example: `new-exercise`. */
  idPrefix: string
  start: ExerciseInput
  /** The live types, in order (`liveTypes`). */
  types: ExerciseType[]
  submitLabel: string
  /** True when the exercise was saved. */
  onSave: (input: ExerciseInput) => boolean
  /** When true, the boxes go back to `start` after a save that worked (for adding several in a row). */
  resetOnSave: boolean
}

export function ExerciseForm(props: ExerciseFormProps): JSX.Element {
  const [fields, setFields] = useState<ExerciseInput>(props.start)
  const p = props.idPrefix
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (props.onSave(fields) && props.resetOnSave) setFields(props.start)
  }
  return (
    <form className="exercise-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={p + '-name'}>Name</label>
        <input id={p + '-name'} type="text" autoComplete="off" value={fields.name} onChange={(e) => setFields({ ...fields, name: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor={p + '-type'}>Type</label>
        <select id={p + '-type'} value={fields.typeId} onChange={(e) => setFields({ ...fields, typeId: e.target.value })}>
          {props.types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor={p + '-howto'}>How to do it</label>
        <textarea id={p + '-howto'} rows={4} value={fields.howTo} onChange={(e) => setFields({ ...fields, howTo: e.target.value })} />
      </div>
      <button type="submit">{props.submitLabel}</button>
    </form>
  )
}
