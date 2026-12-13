# exercise ProgressView.tsx

**File:** `src/exercise/ProgressView.tsx`
**Tests:** `tests/exercise-ProgressView.test.tsx`
**Depends on:** `src/exercise/views.ts`, `src/exercise/TrendLine.tsx`

## Purpose
Progress over time for every exercise that has been logged: a small trend line of its best set each day, with
the same facts in a sentence, and a link to the exercise's page for the full history.

## Interface
```ts
import type { JSX } from 'react'
import type { ProgressRow } from './views.ts'

export interface ProgressViewProps {
  /** `progressRows(data)`. */
  rows: ProgressRow[]
}

export function ProgressView(props: ProgressViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Progress` and `<p className="subtitle">` reading `Your best set each day, for every exercise you have logged.`
- **empty**: with no rows, a `<p className="empty">` reading `Nothing logged yet. Log your sets from the Today page, and your progress shows here.`
- **rows**: otherwise a `<ul className="progress-list">` with one `<li>` per row, in order, holding `<h2>` with `<a href={'#/exercise/library/' + encodeURIComponent(exercise.id)}>` and the exercise's name, then `<TrendLine points={points} label={label} />`, then `<p className="trend-summary">` reading `summary`.

## Shape
```tsx
import type { JSX } from 'react'
import type { ProgressRow } from './views.ts'
import { TrendLine } from './TrendLine.tsx'

<section aria-labelledby="view-title">
  <h1 id="view-title">Progress</h1>
  <p className="subtitle">Your best set each day, for every exercise you have logged.</p>
  {props.rows.length === 0 ? <p className="empty">Nothing logged yet. Log your sets from the Today page, and your progress shows here.</p> : (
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
```

## Out of scope
Picking dates or measures to chart.
