import type { JSX } from 'react'
import type { ExtrasCost } from './plan.ts'
import { dollars, span } from './format.ts'

export interface PlanExtrasProps {
  cost: ExtrasCost
  /** Extras a year. */
  each: number
  /** Months from now until the person stops work. */
  payMonths: number
}

/** What the extras cost altogether and for each year of work, and why the pay needed goes up by more than that. */
export function PlanExtras({ cost, each, payMonths }: PlanExtrasProps): JSX.Element {
  const gap = cost.share - cost.kept
  const costs: [string, number][] = [['While you work, ' + span(cost.workingMonths), cost.working]]
  if (cost.retiredMonths > 0) costs.push(['After you stop work, ' + span(cost.retiredMonths), cost.retired])
  return (
    <>
      <h2>What the extras cost</h2>
      <dl className="retirement-parts">
        {costs.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{dollars(value)}</dd></div>)}
        <div className="retirement-total"><dt>{'Total at ' + dollars(each) + ' a year'}</dt><dd>{dollars(cost.total)}</dd></div>
      </dl>
      {cost.pay === 0 ? <p>What you already have covers them, so your pay does not need to go up.</p> : (
        <>
          <p>{'Shared over your ' + span(payMonths) + ' of work, that is '}<strong>{dollars(cost.share) + ' a year after tax'}</strong>{'. To cover it, you need to earn ' + dollars(cost.pay) + ' a year more before tax.'}</p>
          <h3>Where the extra pay goes each year</h3>
          <dl className="retirement-parts">
            <div><dt>Extra pay before tax</dt><dd>{dollars(cost.pay)}</dd></div>
            <div><dt>Goes in tax</dt><dd>{dollars(-cost.tax)}</dd></div>
            <div className="retirement-total"><dt>Extra take-home pay</dt><dd>{dollars(cost.takeHome)}</dd></div>
            <div><dt>Added to super by employers, after tax</dt><dd>{dollars(cost.superAdded)}</dd></div>
            <div className="retirement-total"><dt>Goes towards the extras</dt><dd>{dollars(cost.kept)}</dd></div>
          </dl>
          <p className="retirement-help">
            {gap >= 0 ? 'The other ' + dollars(gap) + ' a year comes from growth on what you set aside, money the plan had spare, and any change in the Age Pension.'
              : 'That is ' + dollars(-gap) + ' a year more than the extras cost, because money set aside for later can lose value after tax and inflation, and the Age Pension can change.'}
          </p>
        </>
      )}
    </>
  )
}
