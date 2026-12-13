import type { JSX } from 'react'
import type { ProgressRow } from './views.ts'
import { TrendLine } from './TrendLine.tsx'

export interface ProgressViewProps {
  /** `progressRows(data)`. */
  rows: ProgressRow[]
}

export function ProgressView(props: ProgressViewProps): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Progress</h1>
      <p className="subtitle">Your best set each day, for every exercise you have logged.</p>
      {props.rows.length === 0 ? (
        <p className="empty">Nothing logged yet. Log your sets from the Today page, and your progress shows here.</p>
      ) : (
        <ul className="progress-list">
          {props.rows.map((r) => (
            <li key={r.exercise.id}>
              <h2><a href={'#/exercise/library/' + encodeURIComponent(r.exercise.id)}>{r.exercise.name}</a></h2>
              <TrendLine points={r.points} label={r.label} />
              <p className="trend-summary">{r.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
