# exercise TrendLine.tsx

**File:** `src/exercise/TrendLine.tsx`
**Tests:** `tests/exercise-TrendLine.test.tsx`
**Depends on:** `src/exercise/progress.ts`

## Purpose
A small trend line of an exercise's best set each day, drawn as inline SVG with no chart library. It is read out
by its label; the page always puts the same facts in a sentence beside it.

## Interface
```ts
import type { JSX } from 'react'
import type { TrendPoint } from './progress.ts'

export interface TrendLineProps {
  /** `trendPoints(...)`, in the `0 0 300 100` box. */
  points: TrendPoint[]
  /** What the picture shows, for example `Best set each day for Chair squat`. */
  label: string
}

export function TrendLine(props: TrendLineProps): JSX.Element
```

## Rules
- **svg**: one `<svg className="trend" viewBox="0 0 300 100" role="img" aria-label={label}>` with no `width` or `height`, so it scales with the page, starting with `<title>` reading `label`.
- **axis**: then `<line className="trend-axis" x1="10" y1="95" x2="290" y2="95" />`, the base line.
- **line**: then, only when there are two points or more, `<polyline className="trend-line" fill="none">` whose `points` is each point as `x + ',' + y`, joined with a space. Example: `10,90 150,50 290,10`.
- **dots**: then one `<circle className="trend-dot" r="3">` per point, at `cx={x}` and `cy={y}`.

## Shape
```tsx
import type { JSX } from 'react'
import type { TrendPoint } from './progress.ts'

export function TrendLine(props: TrendLineProps): JSX.Element {
  return (
    <svg className="trend" viewBox="0 0 300 100" role="img" aria-label={props.label}>
      <title>{props.label}</title>
      <line className="trend-axis" x1="10" y1="95" x2="290" y2="95" />
      {props.points.length > 1 && <polyline className="trend-line" fill="none" points={props.points.map((p) => p.x + ',' + p.y).join(' ')} />}
      {props.points.map((p, i) => <circle key={i} className="trend-dot" cx={p.x} cy={p.y} r="3" />)}
    </svg>
  )
}
```
Colours come from the stylesheet (`.trend` uses the text colour; `.trend-line` and `.trend-dot` use `currentColor`), never from attributes here.

## Out of scope
Axis labels and numbers (the sentence beside it gives them), hover.
