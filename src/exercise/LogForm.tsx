import { useState, type FormEvent, type JSX, type ReactNode } from 'react'
import { MEASURE_LABELS, SECONDS_HINT, type Amounts, type DateString, type Measure } from './types.ts'
import type { LogInput } from './log.ts'

export interface LogFormProps {
  /** Starts every field id, so two forms on one page never share ids. Example: `log-squat`. */
  idPrefix: string
  exerciseId: string
  measures: Measure[]
  /** The starting boxes: one row per set, one text per measure (`TodayItem.start`). */
  start: string[][]
  /** The day the form starts on, usually today. */
  date: DateString
  submitLabel: string
  /** True when the sets were saved. */
  onSave: (input: LogInput) => boolean
  /** Shows a Cancel button when given. */
  onCancel: (() => void) | null
  /** Shown under the sets, such as the button that starts a rest. */
  children?: ReactNode
}

export function LogForm(props: LogFormProps): JSX.Element {
  const p = props.idPrefix
  const first = (): string[][] => (props.start.length === 0 ? [props.measures.map(() => '')] : props.start.map((row) => [...row]))
  const [date, setDate] = useState(props.date)
  const [rows, setRows] = useState<string[][]>(first)
  const toAmounts = (row: string[]): Amounts => {
    const set: Amounts = {}
    props.measures.forEach((m, i) => {
      const text = (row[i] ?? '').trim()
      if (text !== '') set[m] = Number(text.replace(',', '.'))
    })
    return set
  }
  const change = (r: number, i: number, text: string) => setRows(rows.map((row, ri) => (ri === r ? row.map((t, ti) => (ti === i ? text : t)) : row)))
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (props.onSave({ date, exerciseId: props.exerciseId, sets: rows.map(toAmounts) })) setRows(first())
  }
  return (
    <form className="log-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={p + '-date'}>Date</label>
        <input id={p + '-date'} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      {rows.map((row, r) => (
        <fieldset key={r} className="log-set">
          <legend>{'Set ' + (r + 1)}</legend>
          {props.measures.map((m, i) => (
            <div key={m} className="field">
              <label htmlFor={p + '-' + r + '-' + m}>{MEASURE_LABELS[m]}</label>
              <input id={p + '-' + r + '-' + m} type="text" inputMode="decimal" autoComplete="off" value={row[i] ?? ''} onChange={(e) => change(r, i, e.target.value)} />
            </div>
          ))}
        </fieldset>
      ))}
      {props.measures.includes('seconds') && <p className="hint">{SECONDS_HINT}</p>}
      {props.children}
      <div className="log-buttons">
        <button type="button" className="secondary" onClick={() => setRows([...rows, [...rows[rows.length - 1]]])}>Add a set</button>
        {rows.length > 1 && <button type="button" className="secondary" onClick={() => setRows(rows.slice(0, -1))}>Remove last set</button>}
        <button type="submit">{props.submitLabel}</button>
        {props.onCancel !== null && <button type="button" className="secondary" onClick={props.onCancel}>Cancel</button>}
      </div>
    </form>
  )
}
