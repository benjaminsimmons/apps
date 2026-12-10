import { useState } from 'react'
import type { FormEvent, JSX } from 'react'

export interface TripFormProps {
  /** Starts every field id, so two forms on one page never share ids. Example: `new-trip`. */
  idPrefix: string
  name: string
  start: string
  end: string
  submitLabel: string
  /** True when the trip was saved. */
  onSave: (name: string, start: string, end: string) => boolean
}

export function TripForm(props: TripFormProps): JSX.Element {
  const [name, setName] = useState(props.name)
  const [start, setStart] = useState(props.start)
  const [end, setEnd] = useState(props.end)
  
  const changeStart = (value: string) => {
    setStart(value)
    if (end === '' || end < value) setEnd(value)
  }
  
  const submit = (event: FormEvent) => {
    event.preventDefault()
    props.onSave(name, start, end)
  }
  
  return (
    <form className="trip-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={props.idPrefix + '-name'}>Trip name</label>
        <input 
          id={props.idPrefix + '-name'} 
          type="text" 
          autoComplete="off" 
          value={name} 
          onChange={(e) => setName(e.target.value)} 
        />
      </div>
      <div className="field">
        <label htmlFor={props.idPrefix + '-start'}>First day</label>
        <input 
          id={props.idPrefix + '-start'} 
          type="date" 
          value={start} 
          onChange={(e) => changeStart(e.target.value)} 
        />
      </div>
      <div className="field">
        <label htmlFor={props.idPrefix + '-end'}>Last day</label>
        <input 
          id={props.idPrefix + '-end'} 
          type="date" 
          value={end} 
          onChange={(e) => setEnd(e.target.value)} 
        />
      </div>
      <button type="submit">{props.submitLabel}</button>
    </form>
  )
}
