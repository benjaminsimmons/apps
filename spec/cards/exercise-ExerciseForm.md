# exercise ExerciseForm.tsx

**File:** `src/exercise/ExerciseForm.tsx`
**Tests:** `tests/exercise-ExerciseForm.test.tsx`
**Depends on:** `src/exercise/types.ts`, `src/exercise/library.ts`, `src/exercise/views.ts`

## Purpose
The three boxes for one exercise: its name, its type (which says what a set counts) and how to do it, which Gemini can write when there is a key (#263 (Exercise planner: how-to descriptions, filled in by Gemini)). Used both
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
  /** Asks Gemini to write how to do the exercise named, of the type given. Null when there is no Gemini key. Rejects with a message to show. */
  writeHowTo: ((name: string, typeId: string) => Promise<string>) | null
}

export const HOWTO_NAME_FIRST = 'Write the name first, so Gemini knows which exercise.'
export const HOWTO_CHECK = 'Gemini wrote this. Check it and change anything you like before you save: Gemini can make mistakes.'
export const HOWTO_NO_KEY = 'With your own Gemini key in Settings, Gemini can write this for you.'

export function ExerciseForm(props: ExerciseFormProps): JSX.Element
```

## Rules
- **form**: a `<form className="exercise-form">` holding three `<div className="field">`s, each with a visible `<label htmlFor>` and its box, then `<button type="submit">` reading `submitLabel`, exactly as in the Shape.
- **fields**: `Name` (`<input id={idPrefix + '-name'} type="text" autoComplete="off">`), `Type` (`<select id={idPrefix + '-type'}>` with one `<option value={t.id}>` per type, showing its name) and `How to do it` (`<textarea id={idPrefix + '-howto'} rows={4}>`), starting from `start`. No `required` attribute, so the app's own messages show.
- **save**: submitting calls `preventDefault()` and `onSave` with the three values as they are in the boxes (the data module trims them). When `onSave` returns true and `resetOnSave` is true, every box goes back to `start`.
- **keep**: when `onSave` returns false, or `resetOnSave` is false, the boxes keep what was typed.
- **write-button**: when `writeHowTo` is not null, the `How to do it` field holds, after its box, `<button type="button" className="secondary">` reading `Write with Gemini`, or `Writing…` and disabled while Gemini is asked. When it is null, it holds `<p className="hint">` reading `HOWTO_NO_KEY` instead.
- **write**: clicking it with an empty trimmed name asks nothing and shows `HOWTO_NAME_FIRST`. Otherwise it calls `writeHowTo(name trimmed, typeId)`; the text it gives replaces what is in the `How to do it` box (nothing is saved until the form is submitted) and `HOWTO_CHECK` shows. The message is a `<p role="status">` at the end of the `How to do it` field, and it goes when a save works.
- **write-fails**: while Gemini is asked the button reads `Writing…` and is disabled. When `writeHowTo` rejects, the error's message shows in the same place and the box keeps what was typed.

## Shape
The whole file, exactly:
```tsx
import { useState, type FormEvent, type JSX } from 'react'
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
  /** Asks Gemini to write how to do the exercise named, of the type given. Null when there is no Gemini key. Rejects with a message to show. */
  writeHowTo: ((name: string, typeId: string) => Promise<string>) | null
}

export const HOWTO_NAME_FIRST = 'Write the name first, so Gemini knows which exercise.'
export const HOWTO_CHECK = 'Gemini wrote this. Check it and change anything you like before you save: Gemini can make mistakes.'
export const HOWTO_NO_KEY = 'With your own Gemini key in Settings, Gemini can write this for you.'

export function ExerciseForm(props: ExerciseFormProps): JSX.Element {
  const [fields, setFields] = useState<ExerciseInput>(props.start)
  const [writing, setWriting] = useState(false)
  const [note, setNote] = useState('')
  const p = props.idPrefix
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (props.onSave(fields)) {
      setNote('')
      if (props.resetOnSave) setFields(props.start)
    }
  }
  const write = async () => {
    if (props.writeHowTo === null) return
    const name = fields.name.trim()
    if (name === '') {
      setNote(HOWTO_NAME_FIRST)
      return
    }
    setWriting(true)
    setNote('')
    try {
      const text = await props.writeHowTo(name, fields.typeId)
      setFields((current) => ({ ...current, howTo: text }))
      setNote(HOWTO_CHECK)
    } catch (e) {
      setNote(e instanceof Error ? e.message : String(e))
    } finally {
      setWriting(false)
    }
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
        {props.writeHowTo !== null ? (
          <button type="button" className="secondary" disabled={writing} onClick={() => { void write() }}>{writing ? 'Writing…' : 'Write with Gemini'}</button>
        ) : (
          <p className="hint">{HOWTO_NO_KEY}</p>
        )}
        {note !== '' && <p role="status">{note}</p>}
      </div>
      <button type="submit">{props.submitLabel}</button>
    </form>
  )
}
```

## Out of scope
Checking the values (the data module does that and the page shows its message).
