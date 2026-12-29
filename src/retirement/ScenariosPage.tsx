import { ShareMark } from '../shared/ShareContext.tsx'
import { useState, type JSX } from 'react'
import type { Scenario } from './types.ts'
import type { RetirementActions } from './scenarios.ts'
import { payNeeded, withoutExtras } from './plan.ts'
import { dollars, extrasText, houseText, spendingText } from './format.ts'
import { AdviceWarning } from './AdviceWarning.tsx'
import { routeHash } from '../shared/router.ts'

export interface ScenariosPageProps {
  scenarios: Scenario[]
  actions: RetirementActions
  /** Downloads every scenario and its answer for a spreadsheet. */
  onSpreadsheet: () => void
}

export function ScenariosPage({ scenarios, actions, onSpreadsheet }: ScenariosPageProps): JSX.Element {
  const [deleting, setDeleting] = useState('')
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Scenarios</h1>
      <p className="subtitle">Compare the plans you have saved, and open one to change it.</p>
      {scenarios.length === 0 ? (
        <p className="empty">No scenarios yet. <a href="#/retirement">Work out a plan</a>, then save it to see it here.</p>
      ) : (
        <>
          <ul className="retirement-scenarios">
            {scenarios.map((s) => {
              const pay = payNeeded(withoutExtras(s.inputs))
              const stretchPay = s.inputs.stretch > 0 ? payNeeded(s.inputs) : null
              return (
                <li key={s.id}>
                  <h2><a href={routeHash({ app: 'retirement', view: 'scenario', id: s.id })}>{s.name}</a></h2>
                  <ShareMark id={s.id} />
                  <p className="retirement-pay">{pay === null ? 'No pay is enough' : dollars(pay)}</p>
                  <p>{'a year before tax to retire at ' + s.inputs.retireAge + ' and spend ' + spendingText(s.inputs.stages) + (s.inputs.partner === null ? '' : ' with a partner')}</p>
                  {stretchPay !== null && <p>{dollars(stretchPay) + ' with ' + extrasText(s.inputs)}</p>}
                  {s.inputs.house !== null && <p>{'Counts ' + houseText(s.inputs.house)}</p>}
                  {deleting === s.id ? (
                    <div className="confirm">
                      <p>{'Delete ' + s.name + '?'}</p>
                      <button type="button" className="danger" onClick={() => { actions.remove(s.id); setDeleting('') }}>Delete scenario</button>
                      <button type="button" className="secondary" onClick={() => setDeleting('')}>Keep it</button>
                    </div>
                  ) : (
                    <div className="retirement-row">
                      <a className="retirement-edit" aria-label={'Edit ' + s.name} href={routeHash({ app: 'retirement', view: 'scenario', id: s.id })}>Edit</a>
                      <button type="button" className="secondary" aria-label={'Delete ' + s.name} onClick={() => setDeleting(s.id)}>Delete</button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          <AdviceWarning />
          <button type="button" onClick={onSpreadsheet}>Export to a spreadsheet</button>
        </>
      )}
    </section>
  )
}
