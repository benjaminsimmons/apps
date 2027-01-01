import { useState, type FormEvent, type JSX } from 'react'
import { dayLabel } from '../shared/dates.ts'
import { extrasLeft, hasEnded, lastDay, nextStart } from './nextPlan.ts'
import { planName } from './plans.ts'
import type { DateString, MenuData } from './types.ts'

export interface NextPlanProps {
  data: MenuData
  today: DateString
  /** True when it worked. */
  onBegin: (start: DateString, keepExtras: boolean) => boolean
}

/** Starting the next week: in full once this one has ended, and closed up before that. */
export function NextPlan({ data, today, onBegin }: NextPlanProps): JSX.Element | null {
  const last = lastDay(data)
  const [keep, setKeep] = useState(true)
  /** The day as typed; null for the usual one. */
  const [start, setStart] = useState<DateString | null>(null)
  if (last === null) return null
  const ended = hasEnded(data, today)
  const [thisOne, next] = [planName(data, 0), planName(data, 1).toLowerCase()]
  const left = extrasLeft(data)
  const begin = (event: FormEvent) => {
    event.preventDefault()
    if (!ended && !window.confirm(thisOne + ' has not ended yet. Put it away and start ' + next + '? You cannot go back to it.')) return
    if (onBegin(start ?? nextStart(data, today), keep)) { setStart(null); setKeep(true) }
  }
  const form = (
    <form className="new-week" onSubmit={begin}>
      <div className="field grow">
        <label htmlFor="next-start">First day</label>
        <input id="next-start" type="date" value={start ?? nextStart(data, today)} onChange={(e) => setStart(e.target.value)} />
      </div>
      {left.length > 0 && (
        <div className="check">
          <input id="next-extras" type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
          <label htmlFor="next-extras">{'Keep the extra items not ticked off: ' + left.map((e) => e.name).join(', ')}</label>
        </div>
      )}
      <button type="submit">{'Start ' + next}</button>
    </form>
  )
  return ended
    ? <div className="week-ended"><p>{thisOne + ' ended on ' + dayLabel(last) + '.'}</p>{form}</div>
    : <details className="list-tools"><summary>{'Start ' + next + ' early'}</summary>{form}</details>
}
