import { useState, type JSX, type PointerEvent } from 'react'
import { ageTicks, shortDollars, ticks } from './chartScale.ts'
import { dollars } from './format.ts'
import type { YearPoint } from './years.ts'

export interface PlanChartProps {
  years: YearPoint[]
  retireAge: number
}

const WIDTH = 360
const HEIGHT = 220
const LEFT = 44
const RIGHT = 8
const TOP = 18
const BOTTOM = 22

/** Savings and each super by age: a line for each, and a slider that reads out any year. */
export function PlanChart({ years, retireAge }: PlanChartProps): JSX.Element | null {
  const [chosen, setChosen] = useState(retireAge)
  if (years.length < 2) return null
  const from = years[0].age
  const to = years[years.length - 1].age
  const at = years[Math.min(Math.max(chosen, from), to) - from]
  const lines = [{ name: 'Savings outside super', of: (y: YearPoint) => y.savings }, { name: 'Your super', of: (y: YearPoint) => y.supers[0] }]
  if (years[0].supers.length > 1) lines.push({ name: 'Partner\'s super', of: (y) => y.supers[1] })
  const sides = ticks(Math.max(...years.flatMap((y) => lines.map((l) => l.of(y)))))
  const top = sides[sides.length - 1]
  const x = (age: number) => LEFT + ((age - from) / (to - from)) * (WIDTH - LEFT - RIGHT)
  const y = (amount: number) => HEIGHT - BOTTOM - (amount / top) * (HEIGHT - TOP - BOTTOM)
  const point = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    if (box.width === 0) return
    const across = ((event.clientX - box.left) / box.width) * WIDTH
    setChosen(Math.round(from + ((across - LEFT) / (WIDTH - LEFT - RIGHT)) * (to - from)))
  }
  return (
    <figure className="retirement-chart">
      <figcaption>Savings and super by your age, in today's dollars</figcaption>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Line chart of savings and super by age. The slider below reads out each year." onPointerMove={point} onPointerDown={point}>
        {sides.map((amount) => (
          <g key={amount}>
            <line className="grid-line" x1={LEFT} x2={WIDTH - RIGHT} y1={y(amount)} y2={y(amount)} />
            <text x={LEFT - 5} y={y(amount) + 4} textAnchor="end">{shortDollars(amount)}</text>
          </g>
        ))}
        {ageTicks(from, to).map((age) => <text key={age} x={x(age)} y={HEIGHT - 6} textAnchor="middle">{age}</text>)}
        {retireAge > from && retireAge < to && (
          <>
            <line className="stop-line" x1={x(retireAge)} x2={x(retireAge)} y1={TOP} y2={HEIGHT - BOTTOM} />
            <text x={x(retireAge)} y={TOP - 6} textAnchor={x(retireAge) > WIDTH / 2 ? 'end' : 'start'}>You stop work</text>
          </>
        )}
        <line className="chosen-line" x1={x(at.age)} x2={x(at.age)} y1={TOP} y2={HEIGHT - BOTTOM} />
        {lines.map((l, i) => (
          <g key={l.name} className={'series-' + (i + 1)}>
            <polyline points={years.map((p) => x(p.age).toFixed(1) + ',' + y(l.of(p)).toFixed(1)).join(' ')} />
            <circle cx={x(at.age)} cy={y(l.of(at))} r={4} />
          </g>
        ))}
      </svg>
      <label htmlFor="retirement-chart-age">{'At age ' + at.age}</label>
      <input id="retirement-chart-age" type="range" min={from} max={to} value={at.age} aria-valuetext={'Age ' + at.age + ': ' + lines.map((l) => l.name + ' ' + dollars(l.of(at))).join(', ')} onChange={(e) => setChosen(Number(e.target.value))} />
      <dl className="retirement-parts">
        {lines.map((l, i) => (
          <div key={l.name}><dt><span className={'key series-' + (i + 1)} aria-hidden="true" />{l.name}</dt><dd>{dollars(l.of(at))}</dd></div>
        ))}
      </dl>
    </figure>
  )
}
