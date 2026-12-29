import { useState, type FormEvent, type JSX, type ReactNode } from 'react'
import type { Rates } from './types.ts'
import { rateFields, readRates, START_RATES, type RateFields } from './form.ts'

export interface RetirementSettingsViewProps {
  /** What a new plan starts with now. */
  rates: Rates
  /** False when they could not be saved; the app then shows why. */
  onSave: (rates: Rates) => boolean
  /** Where the scenarios are saved. */
  children: ReactNode
}

const BOXES: { key: keyof Rates; label: string }[] = [
  { key: 'inflation', label: 'Inflation (% a year)' },
  { key: 'savingsRate', label: 'Interest on other savings (% a year)' },
  { key: 'superGrowth', label: 'Growth of super (% a year)' },
]

export function RetirementSettingsView({ rates, onSave, children }: RetirementSettingsViewProps): JSX.Element {
  const [fields, setFields] = useState<RateFields>(() => rateFields(rates))
  const [result, setResult] = useState<'' | 'saved' | 'wrong'>('')
  const save = (next: RateFields) => {
    const read = readRates(next)
    setFields(next)
    setResult(read === null ? 'wrong' : onSave(read) ? 'saved' : '')
  }
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Settings</h1>
      <h2>Defaults for new plans</h2>
      <p>Every new plan starts with these. You can still change them in each plan, and scenarios you have already saved keep their own.</p>
      <form onSubmit={(event: FormEvent) => { event.preventDefault(); save(fields) }}>
        <div className="retirement-fields">
          {BOXES.map(({ key, label }) => (
            <div key={key}>
              <label htmlFor={'retirement-default-' + key}>{label}</label>
              <input id={'retirement-default-' + key} type="text" inputMode="decimal" autoComplete="off" value={fields[key]}
                onChange={(event) => { setFields({ ...fields, [key]: event.target.value }); setResult('') }} />
            </div>
          ))}
        </div>
        <div className="retirement-row">
          <button type="submit">Save defaults</button>
          <button type="button" className="secondary" onClick={() => save(rateFields(START_RATES))}>Go back to the app's own</button>
        </div>
      </form>
      {result === 'saved' && <p role="status">Defaults saved.</p>}
      {result === 'wrong' && <p role="alert" className="message">Each one needs a number from 0 to 15.</p>}
      <h2>Where your scenarios are saved</h2>
      {children}
    </section>
  )
}
