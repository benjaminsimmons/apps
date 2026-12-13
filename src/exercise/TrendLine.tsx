import type { JSX } from 'react'
import type { TrendPoint } from './progress.ts'

export interface TrendLineProps {
  /** `trendPoints(...)`, in the `0 0 300 100` box. */
  points: TrendPoint[]
  /** What the picture shows, for example `Best set each day for Chair squat`. */
  label: string
}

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
