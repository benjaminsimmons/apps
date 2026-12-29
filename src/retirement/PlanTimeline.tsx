import type { JSX } from 'react'
import type { TimelineRow } from './plan.ts'
import { SUPER_AGE, usable } from './household.ts'
import { ageText, dollars, span } from './format.ts'

export interface PlanTimelineProps {
  rows: TimelineRow[]
  age: number
  partnerAge: number | null
  /** Months between stopping and using super. */
  selfFunded: number
}

/** What is in savings and in each person's super every time something changes. */
export function PlanTimeline({ rows, age, partnerAge, selfFunded }: PlanTimelineProps): JSX.Element {
  const stop = rows.find((r) => r.events.includes('You stop work'))
  const unlock = rows.find((r) => r.events.includes('Your super unlocks'))
  const at = (r: TimelineRow) => 'You are ' + ageText(age * 12 + r.month) + (partnerAge === null ? '' : ', partner ' + ageText(partnerAge * 12 + r.month))
  const whose = ['Your super', 'Partner\'s super']
  return (
    <>
      <h2>How it plays out</h2>
      {selfFunded > 0 && stop !== undefined && unlock !== undefined && (
        <p>{'You are self-funded for ' + span(selfFunded) + ', until your super unlocks at ' + SUPER_AGE + '. The money you can use goes from ' + dollars(usable(stop)) + ' when you stop work to ' + dollars(usable(unlock) - unlock.supers[0].balance) + ' just before then.'}</p>
      )}
      <ol className="retirement-timeline">
        {rows.map((r) => (
          <li key={r.month}>
            <h3>{r.events.map((e, i) => (i === 0 ? e : e[0].toLowerCase() + e.slice(1))).join(', ')}</h3>
            <p className="retirement-help">{at(r)}</p>
            <dl className="retirement-parts">
              <div><dt>Savings outside super</dt><dd>{dollars(r.savings)}</dd></div>
              {r.supers.map((s, i) => (
                <div key={whose[i]}><dt>{whose[i]}<span className="retirement-help">{s.locked ? ' (locked)' : ' (can be used)'}</span></dt><dd>{dollars(s.balance)}</dd></div>
              ))}
              <div className="retirement-total"><dt>Total</dt><dd>{dollars(r.savings + r.supers.reduce((sum, s) => sum + s.balance, 0))}</dd></div>
              {r.debt > 0 && <div><dt>Owed on your house</dt><dd>{dollars(r.debt)}</dd></div>}
              {r.pension > 0 && <div><dt>Age Pension a year from here</dt><dd>{dollars(r.pension)}</dd></div>}
            </dl>
          </li>
        ))}
      </ol>
      <p className="retirement-help">Spending comes out of savings first, then out of super once it has unlocked.{rows.some((r) => r.pension > 0) && ' The Age Pension goes up as your savings and super go down.'}</p>
    </>
  )
}
