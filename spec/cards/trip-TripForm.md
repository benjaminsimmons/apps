# trip TripForm.tsx

**File:** `src/trip/TripForm.tsx`
**Tests:** `tests/trip-TripForm.test.tsx`
**Depends on:** (none)

## Purpose
The three boxes for a trip, its name and its first and last day, used both to make a new trip and to change one.

## Interface
```ts
import type { JSX } from 'react'

export interface TripFormProps {
  /** Starts every field id, so two forms on one page never share ids. Example: `new-trip`. */
  idPrefix: string
  name: string
  start: string
  end: string
  submitLabel: string
  /** True when the trip was saved. */
  onSave: (name: string, start: string, end: string) => boolean
}

export function TripForm(props: TripFormProps): JSX.Element
```

## Rules
- **form**: a `<form className="trip-form">` holding three `<div className="field">`s, each with a visible `<label htmlFor>` and its input, then `<button type="submit">` reading `submitLabel`.
- **fields**: `Trip name` (`<input id={idPrefix + '-name'} type="text" autoComplete="off">`), `First day` (`<input id={idPrefix + '-start'} type="date">`) and `Last day` (`<input id={idPrefix + '-end'} type="date">`), starting from `name`, `start` and `end`. No `required` attribute, so the app's own messages show.
- **start-moves-end**: when `First day` changes and `Last day` is empty or before the new first day, `Last day` becomes the new first day too.
- **save**: submitting calls `preventDefault()` and `onSave(name, start, end)` with the boxes' text.

## Shape
```tsx
export function TripForm(props: TripFormProps): JSX.Element {
  const [name, setName] = useState(props.name)
  const [start, setStart] = useState(props.start)
  const [end, setEnd] = useState(props.end)
  const changeStart = (value: string) => {
    setStart(value)
    if (end === '' || end < value) setEnd(value)
  }
  const submit = (event: FormEvent) => { event.preventDefault(); props.onSave(name, start, end) }
  return (
    <form className="trip-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={props.idPrefix + '-name'}>Trip name</label>
        <input id={props.idPrefix + '-name'} type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      {/* First day and Last day the same way, First day using changeStart */}
      <button type="submit">{props.submitLabel}</button>
    </form>
  )
}
```

## Out of scope
Checking the dates (the data module does that and the page shows its message).
