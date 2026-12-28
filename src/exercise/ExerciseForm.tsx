import { useState, type FormEvent, type JSX } from 'react'
import type { ExerciseType } from './types.ts'
import type { ExerciseInput } from './library.ts'
import { LinkFields } from './LinkFields.tsx'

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
      <LinkFields idPrefix={p} links={fields.links ?? []} onChange={(links) => setFields((current) => ({ ...current, links }))} />
      <button type="submit">{props.submitLabel}</button>
    </form>
  )
}
