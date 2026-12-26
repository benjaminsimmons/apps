import type { JSX } from 'react'
import type { TimelineRow } from './plan.ts'
import { SUPER_AGE } from './household.ts'
import { dollars, span } from './format.ts'

export interface PlanTimelineProps {
  rows: TimelineRow[]
  age: number
  partnerAge: number | null
  /** Months between stopping and using super. */
  selfFunded: number
}

/** What there is to use, and what is locked in super, each time something changes. */
export function PlanTimeline({ rows, age, partnerAge, selfFunded }: PlanTimelineProps): JSX.Element {
  const stop = rows.find((r) => r.events.includes('You stop work'))
  const unlock = rows.find((r) => r.events.includes('Your super unlocks'))
  const at = (r: TimelineRow) => 'You are ' + (age + r.month / 12) + (partnerAge === null ? '' : ', partner ' + (partnerAge + r.month / 12))
  return (
    <>
      <h2 id="budget-timeline">How it plays out</h2>
      {selfFunded > 0 && stop !== undefined && unlock !== undefined && (
        <p>{'You are self-funded for ' + span(selfFunded) + ', until your super unlocks at ' + SUPER_AGE + '. The money you can use goes from ' + dollars(stop.usable) + ' when you stop work to ' + dollars(unlock.before) + ' just before then.'}</p>
      )}
      <table className="budget-bands" aria-labelledby="budget-timeline">
        <thead><tr><th scope="col">When</th><th scope="col">You can use</th><th scope="col">Locked in super</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.month}>
              <th scope="row">{r.events.map((e, i) => (i === 0 ? e : e[0].toLowerCase() + e.slice(1))).join(', ')}<span>{at(r)}</span></th>
              <td>{dollars(r.usable)}</td>
              <td>{dollars(r.locked)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
