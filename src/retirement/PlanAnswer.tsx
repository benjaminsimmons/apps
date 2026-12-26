import type { JSX } from 'react'
import type { PlanInputs } from './types.ts'
import type { Band } from './plan.ts'
import { partnerPay } from './household.ts'
import { bandAge, compared, dollars } from './format.ts'

export interface PlanAnswerProps {
  inputs: PlanInputs
  pay: number
  /** The pay that also covers the extras; null when no pay does. */
  stretchPay: number | null
  /** The two pays above with no Age Pension, null where no pay does; or null when the plan counts none. */
  unaided: { pay: number | null; stretchPay: number | null } | null
  /** What the person's pay now would do, or null when they have not given it. */
  now: Band | null
}

const orNone = (pay: number | null) => (pay === null ? 'no amount of pay is enough' : dollars(pay))

/** The pay needed, with a partner's added to it, and what the extras would take. */
export function PlanAnswer({ inputs, pay, stretchPay, unaided, now }: PlanAnswerProps): JSX.Element {
  const theirs = partnerPay(inputs)
  const together = (own: number) => (theirs === 0 ? '' : ' With your partner\'s ' + dollars(theirs) + ', that is ' + dollars(own + theirs) + ' a year together.')
  return (
    <div className="retirement-answer" role="status">
      <p>{'To retire at ' + inputs.retireAge + ' you need to earn about'}</p>
      <p className="retirement-pay">{dollars(pay)}</p>
      <p>{'a year before tax, every year until then.' + together(pay)}</p>
      {pay === 0 && <p>What you already have{theirs === 0 ? '' : ', with your partner\'s pay,'} is enough.</p>}
      {now !== null && (
        <p>{'On the ' + dollars(now.pay) + ' you earn now, you ' + (now.late === null ? 'would never have enough to retire.' : 'could retire at ' + bandAge(now, inputs.retireAge) + (now.late === 0 ? ', on target.' : ', ' + compared(now) + ' than your target.'))}</p>
      )}
      {inputs.stretch > 0 && (
        <p className="retirement-stretch">
          {stretchPay === null ? 'No amount of pay covers the extras of ' + dollars(inputs.stretch) + ' a year.'
            : <>{'With extras of ' + dollars(inputs.stretch) + ' a year: '}<strong>{dollars(stretchPay)}</strong>{', which is ' + dollars(stretchPay - pay) + ' more.' + together(stretchPay)}</>}
        </p>
      )}
      {unaided !== null && (
        <p className="retirement-stretch">
          {'This counts the Age Pension from 67. Without it: ' + orNone(unaided.pay) + (inputs.stretch > 0 ? ', or ' + orNone(unaided.stretchPay) + ' with extras' : '') + '.'}
        </p>
      )}
    </div>
  )
}
