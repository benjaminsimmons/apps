import { useState, type JSX } from 'react'
import { changesThisPlan, comesOff, planChoice, withDays, type PlanChoice, type When } from './planSettings.ts'
import { planName } from './plans.ts'
import { SLOT_LABELS } from './slots.ts'
import { Stepper } from './Stepper.tsx'
import { MAX_AHEAD, MAX_DAYS, MAX_SHOP_DAYS, SLOTS, type MenuData } from './types.ts'

export interface PlanSettingsProps {
  data: MenuData
  /** True when it was saved. */
  onSave: (choice: PlanChoice, when: When) => boolean
}

/** The settings for how many days and meals to plan, how far ahead, and how many days to shop for. */
export function PlanSettings({ data, onSave }: PlanSettingsProps): JSX.Element {
  /** What is changed here and not saved yet. */
  const [draft, setDraft] = useState<PlanChoice | null>(null)
  const [when, setWhen] = useState<When>('next')
  const [saved, setSaved] = useState(false)
  const choice = draft ?? planChoice(data)
  const change = (next: PlanChoice) => { setDraft(next); setSaved(false) }
  const asks = changesThisPlan(data, choice)
  const lost = comesOff(data, choice, when)
  const [thisOne, next] = [planName(data, 0).toLowerCase(), planName(data, 1).toLowerCase()]
  const save = () => {
    if (!onSave(choice, when)) return
    setDraft(null)
    setSaved(true)
  }
  return (
    <section aria-labelledby="planned-title" className="plan-settings">
      <h2 id="planned-title">How you plan and shop</h2>
      <p>Everyone you share the week with uses the same numbers.</p>
      <ul>
        <li><span>Days in each plan</span> <Stepper label="Days in each plan" value={choice.days} least={1} most={MAX_DAYS} onChange={(days) => change(withDays(choice, days))} /></li>
        {SLOTS.map((slot) => {
          const on = choice.slots.includes(slot)
          return (
            <li key={slot}>
              <span className="check">
                <input id={'plan-' + slot} type="checkbox" checked={on} disabled={on && choice.slots.length === 1}
                  onChange={() => change({ ...choice, slots: on ? choice.slots.filter((s) => s !== slot) : [...choice.slots, slot] })} />
                <label htmlFor={'plan-' + slot}>{SLOT_LABELS[slot]}</label>
              </span>
              {on && <Stepper label={SLOT_LABELS[slot] + ' meals in each plan'} value={choice.counts[slot]} least={1} most={choice.days} onChange={(n) => change({ ...choice, counts: { ...choice.counts, [slot]: n } })} />}
            </li>
          )
        })}
        <li><span>Plans ahead</span> <Stepper label="Plans ahead" value={choice.ahead} least={0} most={MAX_AHEAD} onChange={(ahead) => change({ ...choice, ahead })} /></li>
        <li><span>Days to shop for</span> <Stepper label="Days to shop for" value={choice.shopDays} least={1} most={MAX_SHOP_DAYS} onChange={(shopDays) => change({ ...choice, shopDays })} /></li>
      </ul>
      <p className="hint">Use 7 days for a week or 14 for a fortnight. Five dinners in seven days leaves two free nights. At least one meal of the day stays ticked.</p>
      {asks && (
        <fieldset>
          <legend>When should the days and meals change?</legend>
          {([['next', 'From ' + next + ', leaving ' + thisOne + ' as it is'], ['now', 'Now, in ' + thisOne + ' too']] as const).map(([value, label]) => (
            <div className="check" key={value}>
              <input id={'plan-when-' + value} type="radio" name="plan-when" checked={when === value} onChange={() => { setWhen(value); setSaved(false) }} />
              <label htmlFor={'plan-when-' + value}>{label}</label>
            </div>
          ))}
        </fieldset>
      )}
      {lost.length > 0 && (
        <div role="alert" className="message">
          <p>These meals no longer fit and would come off:</p>
          <ul>{lost.map((line) => <li key={line}>{line}</li>)}</ul>
        </div>
      )}
      <button type="button" onClick={save}>{lost.length > 0 ? 'Save and take them off' : 'Save'}</button>
      {draft !== null && <> <button type="button" className="secondary" onClick={() => setDraft(null)}>Cancel</button></>}
      {saved && <p role="status">Saved.</p>}
    </section>
  )
}
