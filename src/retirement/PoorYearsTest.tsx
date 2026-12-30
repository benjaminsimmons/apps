import { useMemo, useState, type JSX } from 'react'
import { ageText, dollars } from './format.ts'
import { tryPoorYears, type PoorRun } from './poorYears.ts'
import type { PlanInputs } from './types.ts'

const YEARS = [1, 2, 3, 5]
const FALLS = [0, -5, -10, -20]

/** Tries a few bad years for super and savings on the plan shown, and says what they would change. */
export function PoorYearsTest({ inputs, pay }: { inputs: PlanInputs; pay: number }): JSX.Element {
  const [run, setRun] = useState<PoorRun>({ when: 'after', years: 3, superGrowth: -10 })
  const key = JSON.stringify(inputs)
  const result = useMemo(() => tryPoorYears(JSON.parse(key) as PlanInputs, pay, run), [key, pay, run])
  const now = inputs.age * 12
  const left = inputs.retireAge - inputs.age
  const lasts = result.runsOut === null
  const parts: [string, string][] = [
    ['On ' + dollars(pay) + ' a year, the money', lasts ? 'still lasts to ' + inputs.lastAge : 'runs out when you are ' + ageText(now + (result.runsOut ?? 0))],
  ]
  if (!lasts) parts.push(
    ['On that pay you could retire at', result.retire === null ? 'no age: it is never enough' : ageText(now + result.retire)],
    ['Pay needed to still retire at ' + inputs.retireAge, result.pay === null ? 'no pay is enough' : dollars(result.pay) + ', which is ' + dollars(result.pay - pay) + ' more'],
  )
  return (
    <section className="retirement-poor" aria-labelledby="retirement-poor">
      <h2 id="retirement-poor">If investments do badly for a few years</h2>
      <div className="retirement-step">
        <label htmlFor="poor-years">Bad years</label>
        <select id="poor-years" value={run.years} onChange={(e) => setRun({ ...run, years: Number(e.target.value) })}>
          {YEARS.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>
      <div className="retirement-step">
        <label htmlFor="poor-when">When</label>
        <select id="poor-when" value={run.when} onChange={(e) => setRun({ ...run, when: e.target.value === 'before' ? 'before' : 'after' })}>
          <option value="after">Just after you stop work</option>
          <option value="before">Just before you stop work</option>
        </select>
      </div>
      <div className="retirement-step">
        <label htmlFor="poor-fall">Each year super</label>
        <select id="poor-fall" value={run.superGrowth} onChange={(e) => setRun({ ...run, superGrowth: Number(e.target.value) })}>
          {FALLS.map((f) => <option key={f} value={f}>{f === 0 ? 'does not grow' : 'falls ' + -f + '%'}</option>)}
        </select>
      </div>
      <dl className="retirement-parts" aria-live="polite">{parts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      {run.when === 'before' && run.years > left && <p className="retirement-help">{left === 1 ? 'Only the year before you stop work is counted.' : 'Only the ' + left + ' years before you stop work are counted.'}</p>}
      <p className="retirement-help">In those years your other savings earn no interest. After them, both go back to the rates in the plan. It is only an example, not a forecast.</p>
    </section>
  )
}
