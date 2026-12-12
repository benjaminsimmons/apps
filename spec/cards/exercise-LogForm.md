# exercise LogForm.tsx

**File:** `src/exercise/LogForm.tsx`
**Tests:** `tests/exercise-LogForm.test.tsx`
**Depends on:** `src/exercise/types.ts`, `src/exercise/log.ts`

## Purpose
Logging the sets of one exercise: the day, then one row of boxes per set (reps, seconds, kilograms or
kilometres, whatever the exercise counts), started from the plan's targets so a usual day is one press of Save.

## Interface
```ts
import type { JSX } from 'react'
import type { DateString, Measure } from './types.ts'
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
}

export function LogForm(props: LogFormProps): JSX.Element
```

## Rules
- **form**: a `<form className="log-form">` holding, in order: a `<div className="field">` with a visible `<label htmlFor={p + '-date'}>` reading `Date` and `<input id={p + '-date'} type="date">` starting from `date`; one `<fieldset className="log-set">` per row; then `<div className="log-buttons">`, exactly as in the Shape (`p` is `idPrefix`).
- **rows**: each fieldset starts with `<legend>` reading `Set ` + its number from 1, then one `<div className="field">` per measure with a visible `<label htmlFor={p + '-' + r + '-' + m}>` reading `MEASURE_LABELS[m]` and `<input id={p + '-' + r + '-' + m} type="text" inputMode="decimal" autoComplete="off">`, where `r` is the row's index from 0. The rows start from `start`; when `start` is empty there is one row of empty boxes. No `required` attribute anywhere, so the app's own messages show.
- **buttons**: `log-buttons` holds `Add a set` (`type="button"`, `className="secondary"`), then `Remove last set` (`type="button"`, `className="secondary"`, only while there is more than one row), then `<button type="submit">` reading `submitLabel`, then `Cancel` (`type="button"`, `className="secondary"`, calling `onCancel`, only when it is not null).
- **add-set**: `Add a set` adds a row that is a copy of the last row's boxes. `Remove last set` removes the last row.
- **save**: submitting calls `preventDefault()` and `onSave({ date, exerciseId, sets })`, where `sets` has one `Amounts` per row: each box's text is trimmed; an empty box is left out; any other text becomes `Number(text.replace(',', '.'))` (so `2,5` is 2.5, and words become `NaN`, which the data module turns into its message). Example: rows `[['10'], ['']]` for `['reps']` give `sets` `[{ reps: 10 }, {}]`.
- **reset**: when `onSave` returns true, the rows go back to `start` (the date stays as it is); when it returns false, everything typed stays.

## Shape
```tsx
import { useState, type FormEvent, type JSX } from 'react'
import { MEASURE_LABELS, type Amounts, type DateString, type Measure } from './types.ts'
import type { LogInput } from './log.ts'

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
      <div className="log-buttons">
        <button type="button" className="secondary" onClick={() => setRows([...rows, [...rows[rows.length - 1]]])}>Add a set</button>
        {rows.length > 1 && <button type="button" className="secondary" onClick={() => setRows(rows.slice(0, -1))}>Remove last set</button>}
        <button type="submit">{props.submitLabel}</button>
        {props.onCancel !== null && <button type="button" className="secondary" onClick={props.onCancel}>Cancel</button>}
      </div>
    </form>
  )
}
```

## Out of scope
Checking the numbers (the data module does that and the page shows its message).
