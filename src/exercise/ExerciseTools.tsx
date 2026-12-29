import { useState, type JSX } from 'react'
import type { Exercise, ExerciseType } from './types.ts'
import type { ExerciseInput } from './library.ts'
import { ExerciseForm } from './ExerciseForm.tsx'
import { linksOf } from './links.ts'

export interface ExerciseToolsProps {
  exercise: Exercise
  /** The live types, in order (`liveTypes`). */
  types: ExerciseType[]
  /** True when the change was saved. */
  onSave: (input: ExerciseInput) => boolean
  onDelete: () => void
  /** Asks Gemini to write how to do an exercise; null when there is no Gemini key (`ExerciseForm`'s `writeHowTo`). */
  writeHowTo: ((name: string, typeId: string) => Promise<string>) | null
}

export function ExerciseTools(props: ExerciseToolsProps): JSX.Element {
  const [saved, setSaved] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const e = props.exercise
  const links = linksOf(e)
  const save = (input: ExerciseInput): boolean => {
    const ok = props.onSave(input)
    setSaved(ok)
    return ok
  }
  return (
    <details className="list-tools">
      <summary>Change this exercise</summary>
      <ExerciseForm idPrefix="edit-exercise" start={{ name: e.name, typeId: e.typeId, howTo: e.howTo, ...(links.length > 0 ? { links } : {}) }} types={props.types} submitLabel="Save changes" onSave={save} resetOnSave={false} writeHowTo={props.writeHowTo} />
      {saved && <p role="status">Changes saved.</p>}
      <div className="list-delete">
        {confirming ? (
          <>
            <p>Delete this exercise? It comes out of every plan. Your logged sets are kept.</p>
            <button type="button" className="danger" onClick={props.onDelete}>Yes, delete this exercise</button>
            <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete exercise</button>
        )}
      </div>
    </details>
  )
}
