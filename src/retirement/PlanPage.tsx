import { ShareNote } from '../shared/ShareContext.tsx'
import { useRef, useState, type FormEvent, type JSX } from 'react'
import type { PlanInputs, Rates, Scenario } from './types.ts'
import type { RetirementActions } from './scenarios.ts'
import { fieldsFrom, NEW_FIELDS, rateFields, readFields } from './form.ts'
import { PlanBar } from './PlanBar.tsx'
import { PlanForm } from './PlanForm.tsx'
import { PlanResults } from './PlanResults.tsx'

export interface PlanPageProps {
  /** The scenario being edited, or null for a new plan. Give the page a `key`, so each scenario starts afresh. */
  scenario: Scenario | null
  /** What a new plan starts with. */
  rates: Rates
  actions: RetirementActions
  /** Called with a scenario's id once it has been added. */
  onAdded: (id: string) => void
}

/** The numbers, the answer as they are typed, and saving them as a scenario. */
export function PlanPage({ scenario, rates, actions, onAdded }: PlanPageProps): JSX.Element {
  const [fields, setFields] = useState(() => (scenario === null ? { ...NEW_FIELDS, ...rateFields(rates) } : fieldsFrom(scenario.inputs)))
  const [name, setName] = useState(scenario?.name ?? '')
  const [saved, setSaved] = useState(false)
  const answer = useRef<HTMLDivElement>(null)
  const { inputs, problem } = readFields(fields)
  // The last numbers that were complete, so the bar stays put while one of them is typed again.
  const [complete, setComplete] = useState(inputs)
  const inBar = inputs ?? complete
  const changed = scenario !== null && (name.trim() !== scenario.name || JSON.stringify(inputs) !== JSON.stringify(readFields(fieldsFrom(scenario.inputs)).inputs))
  const add = (plan: PlanInputs, as: string) => { const id = actions.add(as, plan); if (id !== null) onAdded(id) }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (inputs === null) return
    if (scenario === null) add(inputs, name)
    else setSaved(actions.save(scenario.id, name, inputs))
  }
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">{scenario === null ? 'What do I need to earn?' : scenario.name}</h1>
      {scenario !== null && <ShareNote of={scenario.id} />}
      <p className="subtitle">Work out the pay, before tax, that lets you retire when you want to.</p>
      {inBar !== null && <PlanBar inputs={inBar} waiting={inputs === null} onDetails={() => { answer.current?.scrollIntoView(); answer.current?.focus({ preventScroll: true }) }} />}
      <PlanForm fields={fields} onChange={(next) => { setFields(next); setSaved(false); setComplete((before) => readFields(next).inputs ?? before) }} />
      {problem !== '' && <p role="alert" className="message">{problem}</p>}
      {inputs === null && problem === '' && <p className="empty">Enter your age and yearly spending to see the answer. Every change in spending needs an amount and an age.</p>}
      {inputs !== null && (
        <>
          <div ref={answer} tabIndex={-1} className="retirement-results"><PlanResults inputs={inputs} /></div>
          <h2>{scenario === null ? 'Save as a scenario' : 'Save your changes'}</h2>
          <form className="retirement-save" onSubmit={submit}>
            <div>
              <label htmlFor="retirement-name">Scenario name</label>
              <input id="retirement-name" type="text" autoComplete="off" maxLength={100} value={name} onChange={(event) => { setName(event.target.value); setSaved(false) }} />
            </div>
            <button type="submit">{scenario === null ? 'Save scenario' : 'Save changes'}</button>
            {scenario !== null && <button type="button" className="secondary" onClick={() => add(inputs, name.trim() === scenario.name ? name.trim() + ' (copy)' : name)}>Save as a new scenario</button>}
          </form>
          {saved && !changed && <p role="status">Changes saved.</p>}
          {changed && <p role="status">You have changes that are not saved yet.</p>}
        </>
      )}
    </section>
  )
}
