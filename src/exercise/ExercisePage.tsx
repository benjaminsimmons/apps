import type { JSX, ReactNode } from 'react'
import type { DateString, Exercise, Measure } from './types.ts'
import type { LogInput } from './log.ts'
import type { TrendPoint } from './progress.ts'
import type { LogRow } from './views.ts'
import { LogForm } from './LogForm.tsx'
import { TrendLine } from './TrendLine.tsx'
import { ExerciseLinks } from './ExerciseLinks.tsx'

export interface ExercisePageProps {
  exercise: Exercise
  /** The type's name, or `''` when it is gone. */
  typeName: string
  /** `measuresOf(data, exercise.id)`. */
  measures: Measure[]
  /** `trendPoints` of its history. */
  points: TrendPoint[]
  /** `trendSummary` of its history. */
  summary: string
  /** `logRows(data, exercise.id)`. */
  logs: LogRow[]
  today: DateString
  /** True when the sets were saved. */
  onLog: (input: LogInput) => boolean
  onDeleteLog: (id: string) => void
  /** Shown last. */
  children?: ReactNode
}

export function ExercisePage(props: ExercisePageProps): JSX.Element {
  const lines = props.exercise.howTo.split('\n').map((l) => l.trim()).filter((l) => l !== '')
  return (
    <section className="exercise-page" aria-labelledby="view-title">
      <h1 id="view-title">{props.exercise.name}</h1>
      <p className="subtitle">{props.typeName === '' ? 'No type' : 'Type: ' + props.typeName}</p>
      <h2>How to do it</h2>
      {lines.length === 0 ? <p className="empty">No how-to written yet. Add one under Change this exercise.</p> : lines.map((l, i) => <p key={i}>{l}</p>)}
      <ExerciseLinks exercise={props.exercise} />
      <h2>Progress</h2>
      {props.points.length > 0 && <TrendLine points={props.points} label={'Best set each day for ' + props.exercise.name} />}
      <p className="trend-summary">{props.summary}</p>
      <h2>Log sets</h2>
      {props.measures.length === 0
        ? <p className="empty">This exercise has no type, so there is nothing to count. Pick a type under Change this exercise.</p>
        : <LogForm idPrefix="log-here" exerciseId={props.exercise.id} measures={props.measures} start={[]} date={props.today} submitLabel="Save sets" onSave={props.onLog} onCancel={null} />}
      {props.logs.length > 0 && (
        <>
          <h2>History</h2>
          <ul className="log-list">
            {props.logs.map((r) => (
              <li key={r.id}>
                <span className="log-day">{r.label}</span>
                <span className="log-sets">{r.text}</span>
                <button type="button" className="secondary" aria-label={'Delete the entry for ' + r.label} onClick={() => props.onDeleteLog(r.id)}>Delete</button>
              </li>
            ))}
          </ul>
        </>
      )}
      {props.children}
    </section>
  )
}
