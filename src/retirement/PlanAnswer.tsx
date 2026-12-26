import type { JSX } from 'react'
import type { PlanInputs } from './types.ts'
import type { Band } from './plan.ts'
import { partnerPay } from './household.ts'
import { ageText, bandAge, compared, dollars, extrasText, houseText } from './format.ts'

export interface PlanAnswerProps {
  inputs: PlanInputs
  pay: number
  /** With the extras: the pay needed, null when none is enough; what the person's pay now would do; and what happens when pay covers them only until super. Null with no extras. */
  extras: { pay: number | null; now: Band | null; fromSuper: { pay: number; runsOut: number } | null } | null
  /** The two pays above with no Age Pension, null where no pay does; or null when the plan counts none. */
  unaided: { pay: number | null; stretchPay: number | null } | null
  /** The pays with no money from the home, and what is owed on it at the end; null when the plan counts none. */
  house: { pay: number | null; stretchPay: number | null; debt: number } | null
  /** What the person's pay now would do, or null when they have not given it. */
  now: Band | null
}

const orNone = (pay: number | null) => (pay === null ? 'no amount of pay is enough' : dollars(pay))

/** The pay needed, with a partner's added to it, and what the extras would take. */
export function PlanAnswer({ inputs, pay, extras, unaided, house, now }: PlanAnswerProps): JSX.Element {
  const theirs = partnerPay(inputs)
  const together = (own: number) => (theirs === 0 ? '' : ' With your partner\'s ' + dollars(theirs) + ', that is ' + dollars(own + theirs) + ' a year together.')
  const onPayNow = (band: Band) => 'On the ' + dollars(band.pay) + ' you earn now, you ' + (band.late === null ? 'would never have enough to retire.' : 'could retire at ' + bandAge(band, inputs.retireAge) + (band.late === 0 ? ', on target.' : ', ' + compared(band) + ' than your target.'))
  return (
    <div className="retirement-answer" role="status">
      <p>{'To retire at ' + inputs.retireAge + ' you need to earn about'}</p>
      <p className="retirement-pay">{dollars(pay)}</p>
      <p>{'a year before tax, every year until then.' + together(pay)}</p>
      {pay === 0 && <p>What you already have{theirs === 0 ? '' : ', with your partner\'s pay,'} is enough.</p>}
      {now !== null && (
        <p>{onPayNow(now)}</p>
      )}
      {extras !== null && (
        <div className="retirement-stretch">
          {extras.pay === null ? <p>{'No amount of pay covers ' + extrasText(inputs) + '.'}</p>
            : <p>{'With ' + extrasText(inputs) + ', you need to earn '}<strong>{dollars(extras.pay)}</strong> before tax.</p>}
          {extras.now !== null && <p>{onPayNow(extras.now)}</p>}
          {extras.fromSuper !== null && (
            <p>{'Earning ' + dollars(extras.fromSuper.pay) + ' covers the extras until 60. If super then pays for them, the money runs out when you are ' + ageText(inputs.age * 12 + extras.fromSuper.runsOut) + '.'}</p>
          )}
        </div>
      )}
      {unaided !== null && (
        <p className="retirement-stretch">
          {'This counts the Age Pension from 67. Without it: ' + orNone(unaided.pay) + (inputs.stretch > 0 ? ', or ' + orNone(unaided.stretchPay) + ' with the extras' : '') + '.'}
        </p>
      )}
      {house !== null && inputs.house !== null && (
        <p className="retirement-stretch">
          {'This counts ' + houseText(inputs.house) + '. Without it: ' + orNone(house.pay) + (inputs.stretch > 0 ? ', or ' + orNone(house.stretchPay) + ' with the extras' : '') + '.'
            + (house.debt > 0 ? ' At the end of the plan you would owe about ' + dollars(house.debt) + ' on the house, in today\'s dollars. Check that is well below what it is worth.' : '')}
        </p>
      )}
    </div>
  )
}
