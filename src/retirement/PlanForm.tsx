import type { JSX } from 'react'
import type { PlanBoxes, PlanFields } from './form.ts'
import type { PensionChoice } from './agePension.ts'
import type { HouseKind } from './types.ts'
import { PlanFold } from './PlanFold.tsx'
import { IncomeList } from './IncomeList.tsx'
import { SpendingStages } from './SpendingStages.tsx'

export interface PlanFormProps {
  fields: PlanFields
  onChange: (fields: PlanFields) => void
}

interface Box { key: keyof PlanBoxes; label: string; help?: string }

const MAIN: Box[] = [
  { key: 'age', label: 'Your age now' },
  { key: 'retireAge', label: 'Age you want to retire' },
  { key: 'superSavings', label: 'Super balance now ($)', help: 'Locked until you are 60.' },
  { key: 'savings', label: 'Other savings now ($)', help: 'Money you can use at any time, such as a savings account at the bank.' },
  { key: 'savingsRate', label: 'Interest on other savings (% a year)', help: 'The rate your bank advertises. The app takes off tax and inflation.' },
  { key: 'inflation', label: 'Inflation (% a year)', help: 'How fast prices rise. Set your own default in Settings.' },
  { key: 'workSpending', label: 'Spending a year until you retire ($)', help: 'Leave empty when it is the same as when you first retire. Leave the extras out.' },
]
const EXTRAS: Box[] = [
  { key: 'stretch', label: 'Extras a year ($)', help: 'Optional, on top of your spending every year from now on, for example 20,000 for holidays. You see the pay with and without them.' },
  { key: 'stretchToAge', label: 'Extras until age', help: 'Optional: your age when they stop, for example 75. Leave empty to keep them to the end of the plan.' },
]
const PARTNER: Box[] = [
  { key: 'partnerAge', label: 'Partner\'s age now' },
  { key: 'partnerRetireAge', label: 'Age your partner stops work', help: 'Use their age now if they do not work.' },
  { key: 'partnerSuper', label: 'Partner\'s super balance now ($)', help: 'Locked until they are 60.' },
  { key: 'partnerSavings', label: 'Partner\'s other savings now ($)', help: 'Leave out anything you have already counted as yours.' },
]
const HOUSE_AGE: Box = { key: 'houseAge', label: 'Your age when you get it' }
const LOAN_RATE: Box = { key: 'houseRate', label: 'Interest on the loan (% a year)', help: 'Added to what you owe; you pay nothing until the house is sold. 3.95 is the government scheme\'s rate; private lenders usually charge more.' }
const HOUSE: Record<HouseKind, Box[]> = {
  sell: [{ key: 'houseAmount', label: 'Money you keep ($)', help: 'What is left after buying the next home and the costs of selling and moving.' }, HOUSE_AGE],
  'borrow-once': [{ key: 'houseAmount', label: 'Amount you borrow ($)' }, HOUSE_AGE, LOAN_RATE],
  'borrow-yearly': [
    { key: 'houseAmount', label: 'Amount you borrow a year ($)' }, { key: 'houseAge', label: 'Your age when it starts', help: 'The government scheme starts at 67.' },
    { key: 'houseToAge', label: 'Borrow until age', help: 'Optional. Leave empty to go on to the end of the plan.' }, LOAN_RATE,
  ],
}
const MORE: Box[] = [
  { key: 'superGrowth', label: 'Growth of super (% a year)', help: 'After its fees and tax, before inflation. Your fund shows what it has returned.' },
  { key: 'lastAge', label: 'Age your money lasts to', help: 'For a couple, the age of the younger one.' },
  { key: 'superRate', label: 'Employer super (%)', help: 'Paid on top of pay. Use 0 if nobody pays it for you.' },
]

/** The numbers a plan is worked out from; the ones most people leave alone are folded away. */
export function PlanForm({ fields, onChange }: PlanFormProps): JSX.Element {
  const box = ({ key, label, help }: Box) => (
    <div key={key}>
      <label htmlFor={'retirement-' + key}>{label}</label>
      <input id={'retirement-' + key} type="text" inputMode="decimal" autoComplete="off" value={fields[key]}
        aria-describedby={help === undefined ? undefined : 'retirement-' + key + '-help'}
        onChange={(event) => onChange({ ...fields, [key]: event.target.value })} />
      {help !== undefined && <p className="retirement-help" id={'retirement-' + key + '-help'}>{help}</p>}
    </div>
  )
  return (
    <>
      <div className="retirement-fields">{MAIN.map(box)}</div>
      <SpendingStages stages={fields.stages} onChange={(stages) => onChange({ ...fields, stages })} />
      <PlanFold title="Extras, such as holidays (optional)" used={fields.stretch !== '' || fields.stretchToAge !== ''}>
        <div className="retirement-fields">{EXTRAS.map(box)}</div>
      </PlanFold>
      <PlanFold title="What you earn now (optional)" used={fields.incomes.some((i) => i.pay !== '')}>
        <IncomeList whose="Your" id="retirement-income" incomes={fields.incomes} onChange={(incomes) => onChange({ ...fields, incomes })}
          help="Optional: every job you have now, to see when you could retire on what you already earn." />
      </PlanFold>
      <label className="retirement-tick">
        <input type="checkbox" checked={fields.partner} onChange={(event) => onChange({ ...fields, partner: event.target.checked })} />
        Include my spouse or partner
      </label>
      {fields.partner && (
        <>
          <div className="retirement-fields">{PARTNER.map(box)}</div>
          <IncomeList whose="Partner's" id="retirement-partner-income" incomes={fields.partnerIncomes} onChange={(partnerIncomes) => onChange({ ...fields, partnerIncomes })}
            help="Every job they have. They are added together and taxed as one, as they are at tax time." />
        </>
      )}
      <div className="retirement-fields">
        <div>
          <label htmlFor="retirement-agePension">Age Pension from 67</label>
          <select id="retirement-agePension" value={fields.agePension} aria-describedby="retirement-agePension-help"
            onChange={(event) => onChange({ ...fields, agePension: event.target.value as PensionChoice })}>
            <option value="homeowner">Count it: I own my home</option>
            <option value="non-homeowner">Count it: I do not own my home</option>
            <option value="none">Leave it out</option>
          </select>
          <p className="retirement-help" id="retirement-agePension-help">Worked out from your savings, super and pay as the plan goes on. You see the pay with and without it.</p>
        </div>
      </div>
      <PlanFold title="Money from your house (optional)" used={fields.house !== 'none'}>
        <div className="retirement-fields">
          <div>
            <label htmlFor="retirement-house">Money from your house</label>
            <select id="retirement-house" value={fields.house} aria-describedby="retirement-house-help"
              onChange={(event) => onChange({ ...fields, house: event.target.value as PlanFields['house'] })}>
              <option value="none">Leave it out</option>
              <option value="sell">Sell, and buy something cheaper</option>
              <option value="borrow-once">Borrow once against it</option>
              <option value="borrow-yearly">Borrow some every year</option>
            </select>
            <p className="retirement-help" id="retirement-house-help">In today's dollars. You see the pay with and without it, and what you would owe.</p>
          </div>
          {fields.house !== 'none' && HOUSE[fields.house].map(box)}
        </div>
      </PlanFold>
      <details className="list-tools">
        <summary>Assumptions you can change</summary>
        <div className="retirement-fields">{MORE.map(box)}</div>
      </details>
    </>
  )
}
