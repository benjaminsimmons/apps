import { useState, type FormEvent, type JSX } from 'react'
import type { FreezerInput } from './freezer.ts'

export interface FreezerFormProps {
  /** Starts every field id. */
  idPrefix: string
  start: FreezerInput
  submitLabel: string
  /** True when it was saved. */
  onSave: (input: FreezerInput) => boolean
}

/** A number box's text as a number; a blank box is not one, so saving says what to enter. */
const numberIn = (text: string): number => (text.trim() === '' ? NaN : Number(text))

/** What a snack or dessert is called, and how many a batch makes. */
export function FreezerForm({ idPrefix: p, start, submitLabel, onSave }: FreezerFormProps): JSX.Element {
  const [name, setName] = useState(start.name)
  const [kind, setKind] = useState(start.kind)
  const [makes, setMakes] = useState(String(start.makes))
  const [low, setLow] = useState(String(start.low))
  const [months, setMonths] = useState(String(start.months))
  const number = (id: string, label: string, value: string, set: (v: string) => void) => (
    <div className="field">
      <label htmlFor={p + id}>{label}</label>
      <input id={p + id} type="number" inputMode="numeric" value={value} onChange={(e) => set(e.target.value)} />
    </div>
  )
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onSave({ name, kind, makes: numberIn(makes), low: numberIn(low), months: numberIn(months) })
  }
  return (
    <form className="extra-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={p + '-name'}>Name</label>
        <input id={p + '-name'} type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor={p + '-kind'}>Snack or dessert</label>
        <select id={p + '-kind'} value={kind} onChange={(e) => setKind(e.target.value === 'dessert' ? 'dessert' : 'snack')}>
          <option value="snack">Snack</option>
          <option value="dessert">Dessert</option>
        </select>
      </div>
      {number('-makes', 'Portions in one batch', makes, setMakes)}
      {number('-low', 'Remind me to make more when this many are left', low, setLow)}
      {number('-months', 'Months it keeps in the freezer', months, setMonths)}
      <button type="submit">{submitLabel}</button>
    </form>
  )
}
