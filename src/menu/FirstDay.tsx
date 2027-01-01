import { useState, type JSX } from 'react'
import type { DateString } from './types.ts'

export interface FirstDayProps {
  /** What the week is called, such as `this week`. */
  name: string
  start: DateString
  /** True when it was saved. */
  onSave: (start: DateString) => boolean
}

/** Changing the day this week starts on. */
export function FirstDay({ name, start, onSave }: FirstDayProps): JSX.Element {
  /** The day as typed; null until it is changed. */
  const [typed, setTyped] = useState<DateString | null>(null)
  return (
    <details className="list-tools">
      <summary>Change the first day</summary>
      <form className="new-week" onSubmit={(event) => { event.preventDefault(); if (onSave(typed ?? start)) setTyped(null) }}>
        <div className="field grow">
          <label htmlFor="first-day">{'First day of ' + name}</label>
          <input id="first-day" type="date" value={typed ?? start} onChange={(e) => setTyped(e.target.value)} />
        </div>
        <button type="submit">Save</button>
      </form>
      <p>The meals stay in the same order, and the ones planned after it move with it.</p>
    </details>
  )
}
