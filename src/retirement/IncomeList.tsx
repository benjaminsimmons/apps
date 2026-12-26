import type { JSX } from 'react'
import type { IncomeFields } from './form.ts'

export interface IncomeListProps {
  /** Whose they are, for the labels: `Your` or `Partner's`. */
  whose: string
  /** Tells the two lists' boxes apart. */
  id: string
  incomes: IncomeFields[]
  help: string
  onChange: (incomes: IncomeFields[]) => void
}

/** One person's jobs and other incomes, as many as they have. */
export function IncomeList({ whose, id, incomes, help, onChange }: IncomeListProps): JSX.Element {
  const change = (at: number, part: Partial<IncomeFields>) => onChange(incomes.map((income, i) => (i === at ? { ...income, ...part } : income)))
  return (
    <fieldset className="retirement-incomes">
      <legend>{whose + ' incomes'}</legend>
      <p className="retirement-help">{help}</p>
      {incomes.map((income, i) => {
        const name = whose + ' income ' + (i + 1)
        return (
          <div className="retirement-income" key={i}>
            <div>
              <label htmlFor={id + '-name-' + i}>{name + ': what it is'}</label>
              <input id={id + '-name-' + i} type="text" autoComplete="off" maxLength={100} value={income.name} onChange={(event) => change(i, { name: event.target.value })} />
            </div>
            <div>
              <label htmlFor={id + '-pay-' + i}>{name + ': a year before tax ($)'}</label>
              <input id={id + '-pay-' + i} type="text" inputMode="decimal" autoComplete="off" value={income.pay} onChange={(event) => change(i, { pay: event.target.value })} />
            </div>
            {incomes.length > 1 && <button type="button" className="secondary" aria-label={'Remove ' + name} onClick={() => onChange(incomes.filter((_, at) => at !== i))}>Remove</button>}
          </div>
        )
      })}
      <button type="button" className="secondary" onClick={() => onChange([...incomes, { name: '', pay: '' }])}>{'Add another of ' + (whose === 'Your' ? 'your' : 'your partner\'s') + ' incomes'}</button>
    </fieldset>
  )
}
