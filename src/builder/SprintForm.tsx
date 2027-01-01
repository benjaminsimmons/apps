/** The form for a sprint's name, goal and dates: for a new sprint, and to change one. */
import { useState, type FormEvent, type JSX } from 'react'
import { ClearDate } from '../planner/ClearDate.tsx'
import type { DateString } from '../planner/types.ts'

export interface SprintFields { name: string; goal: string; start: DateString; end: DateString }

export interface SprintFormProps {
  /** Starts the ids of its boxes, so two forms can be on one page. */
  id: string
  /** What the form holds to begin with. */
  from: SprintFields
  button: string
  /** Saves the form; true when it was saved. */
  onSave: (fields: SprintFields) => boolean
}

export function SprintForm({ id, from, button, onSave }: SprintFormProps): JSX.Element {
  const [saved, setSaved] = useState(false)
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const text = (key: string) => String(form.get(key) ?? '')
    setSaved(onSave({ name: text('name'), goal: text('goal'), start: text('start'), end: text('end') }))
  }
  const date = (key: 'start' | 'end', label: string) => (
    <p>
      <label htmlFor={id + '-' + key}>{label}</label>
      <span className="date-box">
        <input id={id + '-' + key} name={key} type="date" defaultValue={from[key]} />
        <ClearDate box={id + '-' + key} what={label.toLowerCase()} />
      </span>
    </p>
  )
  return (
    <form className="sprint-form" onSubmit={submit} onChange={() => { setSaved(false) }}>
      <p>
        <label htmlFor={id + '-name'}>Name</label>
        <input id={id + '-name'} name="name" type="text" defaultValue={from.name} maxLength={60} autoComplete="off" />
      </p>
      <p>
        <label htmlFor={id + '-goal'}>Goal</label>
        <textarea id={id + '-goal'} name="goal" defaultValue={from.goal} maxLength={300} />
      </p>
      {date('start', 'Start')}
      {date('end', 'End')}
      <p><button type="submit">{button}</button></p>
      {saved && <p role="status">Saved.</p>}
    </form>
  )
}
