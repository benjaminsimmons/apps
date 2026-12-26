import type { JSX } from 'react'
import type { StageFields } from './form.ts'

export interface SpendingStagesProps {
  stages: StageFields[]
  onChange: (stages: StageFields[]) => void
}

/** What a year of retirement costs, as many times as it changes: each amount lasts until an age, and the last one to the end. */
export function SpendingStages({ stages, onChange }: SpendingStagesProps): JSX.Element {
  const change = (at: number, part: Partial<StageFields>) => onChange(stages.map((s, i) => (i === at ? { ...s, ...part } : s)))
  // The last amount has no end age.
  const remove = (at: number) => onChange(stages.filter((_, i) => i !== at).map((s, i, left) => (i === left.length - 1 ? { ...s, toAge: '' } : s)))
  const from = (i: number) => (stages[i - 1].toAge.trim() === '' ? 'then' : stages[i - 1].toAge.trim())
  return (
    <fieldset className="retirement-incomes">
      <legend>Spending in retirement</legend>
      <p className="retirement-help">In today's dollars, before any extras. For both of you, if you include a partner. Add a change if you expect to spend less, or more, from some age.</p>
      {stages.map((stage, i) => (
        <div className="retirement-income" key={i}>
          <div>
            <label htmlFor={'retirement-stage-' + i}>{i === 0 ? 'Spending a year in retirement ($)' : 'Spending a year from ' + from(i) + ' ($)'}</label>
            <input id={'retirement-stage-' + i} type="text" inputMode="decimal" autoComplete="off" value={stage.spending} onChange={(event) => change(i, { spending: event.target.value })} />
          </div>
          {i < stages.length - 1 && (
            <div>
              <label htmlFor={'retirement-stage-to-' + i}>{'Until you are (age, stage ' + (i + 1) + ')'}</label>
              <input id={'retirement-stage-to-' + i} type="text" inputMode="numeric" autoComplete="off" value={stage.toAge} onChange={(event) => change(i, { toAge: event.target.value })} />
            </div>
          )}
          {stages.length > 1 && <button type="button" className="secondary" aria-label={'Remove spending stage ' + (i + 1)} onClick={() => remove(i)}>Remove</button>}
        </div>
      ))}
      <button type="button" className="secondary" onClick={() => onChange([...stages, { spending: '', toAge: '' }])}>Add a change in spending</button>
    </fieldset>
  )
}
