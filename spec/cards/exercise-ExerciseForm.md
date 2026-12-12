# exercise ExerciseForm.tsx

**File:** `src/exercise/ExerciseForm.tsx`
**Tests:** `tests/exercise-ExerciseForm.test.tsx`
**Depends on:** `src/exercise/types.ts`, `src/exercise/library.ts`, `src/exercise/views.ts`

## Purpose
The three boxes for one exercise: its name, its type (which says what a set counts) and how to do it. Used both
to add an exercise to the library and to change one.

## Interface
```ts
import type { JSX } from 'react'
import type { ExerciseType } from './types.ts'
import type { ExerciseInput } from './library.ts'

export interface ExerciseFormProps {
  /** Starts every field id, so two forms on one page never share ids. Example: `new-exercise`. */
  idPrefix: string
  start: ExerciseInput
  /** The live types, in order (`liveTypes`). */
  types: ExerciseType[]
  submitLabel: string
  /** True when the exercise was saved. */
  onSave: (input: ExerciseInput) => boolean
  /** When true, the boxes go back to `start` after a save that worked (for adding several in a row). */
  resetOnSave: boolean
}

export function ExerciseForm(props: ExerciseFormProps): JSX.Element
```

## Rules
- **form**: a `<form className="exercise-form">` holding three `<div className="field">`s, each with a visible `<label htmlFor>` and its box, then `<button type="submit">` reading `submitLabel`, exactly as in the Shape.
- **fields**: `Name` (`<input id={idPrefix + '-name'} type="text" autoComplete="off">`), `Type` (`<select id={idPrefix + '-type'}>` with one `<option value={t.id}>` per type, showing its name) and `How to do it` (`<textarea id={idPrefix + '-howto'} rows={4}>`), starting from `start`. No `required` attribute, so the app's own messages show.
- **save**: submitting calls `preventDefault()` and `onSave` with the three values as they are in the boxes (the data module trims them). When `onSave` returns true and `resetOnSave` is true, every box goes back to `start`.
- **keep**: when `onSave` returns false, or `resetOnSave` is false, the boxes keep what was typed.

## Shape
```tsx
import { useState, type FormEvent, type JSX } from 'react'
import type { ExerciseType } from './types.ts'
import type { ExerciseInput } from './library.ts'

export function ExerciseForm(props: ExerciseFormProps): JSX.Element {
  const [fields, setFields] = useState<ExerciseInput>(props.start)
  const p = props.idPrefix
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (props.onSave(fields) && props.resetOnSave) setFields(props.start)
  }
  return (
    <form className="exercise-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={p + '-name'}>Name</label>
        <input id={p + '-name'} type="text" autoComplete="off" value={fields.name} onChange={(e) => setFields({ ...fields, name: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor={p + '-type'}>Type</label>
        <select id={p + '-type'} value={fields.typeId} onChange={(e) => setFields({ ...fields, typeId: e.target.value })}>
          {props.types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor={p + '-howto'}>How to do it</label>
        <textarea id={p + '-howto'} rows={4} value={fields.howTo} onChange={(e) => setFields({ ...fields, howTo: e.target.value })} />
      </div>
      <button type="submit">{props.submitLabel}</button>
    </form>
  )
}
```

## Out of scope
Checking the values (the data module does that and the page shows its message).
