# exercise ExercisePage.tsx

**File:** `src/exercise/ExercisePage.tsx`
**Tests:** `tests/exercise-ExercisePage.test.tsx`
**Depends on:** `src/exercise/types.ts`, `src/exercise/log.ts`, `src/exercise/progress.ts`, `src/exercise/views.ts`, `src/exercise/LogForm.tsx`, `src/exercise/TrendLine.tsx`

## Purpose
One exercise's page: how to do it, its progress as a trend line with the same facts in a sentence, a form to log
sets on any day, and the history of what was logged. The page puts the change-and-delete box under it (as `children`).

## Interface
```ts
import type { JSX, ReactNode } from 'react'
import type { DateString, Exercise, Measure } from './types.ts'
import type { LogInput } from './log.ts'
import type { TrendPoint } from './progress.ts'
import type { LogRow } from './views.ts'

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

export function ExercisePage(props: ExercisePageProps): JSX.Element
```

## Rules
- **heading**: a `<section className="exercise-page" aria-labelledby="view-title">` starting with `<h1 id="view-title">` reading the exercise's name and `<p className="subtitle">` reading `'Type: ' + typeName`, or `No type` when `typeName` is `''`.
- **how-to**: then `<h2>` reading `How to do it` and one `<p>` per line of `howTo` (split on `\n`, each trimmed, blank lines left out); with no lines, `<p className="empty">` reading `No how-to written yet. Add one under Change this exercise.`
- **progress**: then `<h2>` reading `Progress`, then, only when there are points, `<TrendLine points={points} label={'Best set each day for ' + exercise.name} />`, then always `<p className="trend-summary">` reading `summary`.
- **log**: then `<h2>` reading `Log sets` and `<LogForm idPrefix="log-here" exerciseId={exercise.id} measures={measures} start={[]} date={today} submitLabel="Save sets" onSave={onLog} onCancel={null} />`. With no measures, instead of the form, `<p className="empty">` reading `This exercise has no type, so there is nothing to count. Pick a type under Change this exercise.`
- **history**: then, only when there are logs, `<h2>` reading `History` and `<ul className="log-list">` with one `<li>` per row, in order: `<span className="log-day">` with `label`, `<span className="log-sets">` with `text`, and a `type="button"` button with `className="secondary"` reading `Delete`, with `aria-label={'Delete the entry for ' + label}`, calling `onDeleteLog(id)`.
- **children**: `children` comes last in the section.

## Shape
```tsx
import type { JSX, ReactNode } from 'react'
import type { DateString, Exercise, Measure } from './types.ts'
import type { LogInput } from './log.ts'
import type { TrendPoint } from './progress.ts'
import type { LogRow } from './views.ts'
import { LogForm } from './LogForm.tsx'
import { TrendLine } from './TrendLine.tsx'

export function ExercisePage(props: ExercisePageProps): JSX.Element {
  const lines = props.exercise.howTo.split('\n').map((l) => l.trim()).filter((l) => l !== '')
  return (
    <section className="exercise-page" aria-labelledby="view-title">
      <h1 id="view-title">{props.exercise.name}</h1>
      <p className="subtitle">{props.typeName === '' ? 'No type' : 'Type: ' + props.typeName}</p>
      <h2>How to do it</h2>
      {lines.length === 0 ? <p className="empty">No how-to written yet. Add one under Change this exercise.</p> : lines.map((l, i) => <p key={i}>{l}</p>)}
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
```

## Out of scope
Changing or deleting the exercise (`ExerciseTools.tsx`).
