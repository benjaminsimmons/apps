import { useMemo, useState, type JSX } from 'react'
import type { PlanInputs } from './types.ts'
import { extrasCost, extrasFromSuper, nowBand, payNeeded, planFor, withoutExtras } from './plan.ts'
import { growthNow, workingSpending } from './household.ts'
import { bandAge, compared, dollars, span } from './format.ts'
import { AdviceWarning } from './AdviceWarning.tsx'
import { PlanAnswer } from './PlanAnswer.tsx'
import { PlanChart } from './PlanChart.tsx'
import { PlanExtras } from './PlanExtras.tsx'
import { PlanTimeline } from './PlanTimeline.tsx'
import { PoorYearsTest } from './PoorYearsTest.tsx'

const STEPS = [5_000, 10_000, 20_000]

export interface PlanResultsProps {
  inputs: PlanInputs
}

/** What to earn, where it goes, how the plan plays out, what a few bad years would do, and what earning more or less would do. */
export function PlanResults({ inputs }: PlanResultsProps): JSX.Element {
  const [step, setStep] = useState(STEPS[1])
  const [stretched, setStretched] = useState(false)
  const key = JSON.stringify(inputs)
  const { base, extras, unaided, houseless, plan } = useMemo(() => {
    const p = JSON.parse(key) as PlanInputs
    const bare = withoutExtras(p)
    const found = p.stretch > 0 ? { pay: payNeeded(p), now: nowBand(p), fromSuper: extrasFromSuper(p) } : null
    const alone: PlanInputs = { ...p, agePension: 'none' }
    const without = p.agePension === 'none' ? null : { pay: payNeeded(withoutExtras(alone)), stretchPay: p.stretch > 0 ? payNeeded(alone) : null }
    const kept: PlanInputs = { ...p, house: null }
    const noHouse = p.house === null ? null : { pay: payNeeded(withoutExtras(kept)), stretchPay: p.stretch > 0 ? payNeeded(kept) : null }
    return { base: planFor(bare, step), extras: found, unaided: without, houseless: noHouse, plan: planFor(stretched && found !== null && found.pay !== null ? p : bare, step) }
  }, [key, step, stretched])
  if (base === null || plan === null) return <p role="status" className="message">No amount of pay reaches this plan. Try a later retirement age or less spending.</p>
  const covered = extras !== null && extras.pay !== null
  const parts: [string, number][] = [['Your take-home pay', plan.takeHome]]
  if (inputs.partner !== null) parts.push(['Your partner\'s take-home pay', plan.partnerTakeHome])
  parts.push(['Spending', workingSpending(inputs)])
  if (stretched && covered) parts.push(['Extras', inputs.stretch])
  parts.push(plan.saving < 0 ? ['Taken from savings', -plan.saving] : ['Left to save', plan.saving], ['Added to super by employers, after tax', plan.superEachYear])
  const growth = growthNow(inputs, plan.pay)
  const percent = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace('-0.0', '0.0') + '%'
  return (
    <>
      <PlanAnswer inputs={inputs} pay={base.pay} extras={extras} unaided={unaided} house={houseless === null ? null : { ...houseless, debt: plan.timeline[plan.timeline.length - 1].debt }} now={base.now} />
      <AdviceWarning />
      {extras !== null && extras.pay !== null && <PlanExtras cost={extrasCost(inputs, base.pay, extras.pay)} each={inputs.stretch} payMonths={(inputs.retireAge - inputs.age) * 12} />}
      {covered && (
        <label className="retirement-tick">
          <input type="checkbox" checked={stretched} onChange={(event) => setStretched(event.target.checked)} />
          {'Show everything below with extras of ' + dollars(inputs.stretch) + ' a year'}
        </label>
      )}
      <h2>Where the money goes each year now</h2>
      <dl className="retirement-parts">{parts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{dollars(value)}</dd></div>)}</dl>
      <p className="retirement-help">{'After inflation, and tax on the interest, your savings now grow ' + percent(growth.savings) + ' a year and super grows ' + percent(growth.super) + '.'}</p>
      <PlanChart key={inputs.age + '-' + inputs.retireAge} years={plan.years} retireAge={inputs.retireAge} />
      <PlanTimeline rows={plan.timeline} age={inputs.age} partnerAge={inputs.partner?.age ?? null} selfFunded={plan.selfFunded} />
      <PoorYearsTest inputs={stretched && covered ? inputs : withoutExtras(inputs)} pay={plan.pay} />
      <h2 id="retirement-bands">If you earn more or less</h2>
      <div className="retirement-step">
        <label htmlFor="retirement-step">Show pay in steps of</label>
        <select id="retirement-step" value={step} onChange={(event) => setStep(Number(event.target.value))}>
          {STEPS.map((s) => <option key={s} value={s}>{dollars(s)}</option>)}
        </select>
      </div>
      <table className="retirement-bands" aria-labelledby="retirement-bands">
        <thead><tr><th scope="col">Your pay before tax</th><th scope="col">Retire at</th><th scope="col">{'Compared with ' + inputs.retireAge}</th></tr></thead>
        <tbody>
          {plan.bands.map((b) => (
            <tr key={b.pay} className={b.target ? 'on-target' : b.late !== null && b.late <= 0 ? 'earlier' : 'later'}>
              <th scope="row">{dollars(b.pay)}<span>{dollars(b.takeHome) + ' take-home'}</span></th>
              <td>{bandAge(b, inputs.retireAge)}{b.selfFunded > 0 && <span>{span(b.selfFunded) + ' self-funded'}</span>}</td>
              <td>{compared(b)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="retirement-help">{inputs.agePension === 'none' ? 'It leaves out the Age Pension.' : 'The Age Pension is worked out from today\'s rules, which can change.'} How it works lists what it assumes.</p>
    </>
  )
}
