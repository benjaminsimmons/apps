import { useState, type JSX } from 'react'
import type { SuggestedExercise } from './suggest.ts'

export interface SuggestExercisesProps {
  /** Asks Gemini. Null when there is no Gemini key. Rejects with a message to show. */
  suggest: ((text: string) => Promise<SuggestedExercise[]>) | null
  /** The name of a type, or `''` when it is gone. */
  typeName: (typeId: string) => string
  /** True when the exercise was added. */
  onAdd: (exercise: SuggestedExercise) => boolean
}

export const SUGGEST_NO_KEY = 'To get exercise ideas from Gemini, add your own Gemini key in Settings.'
export const SUGGEST_WRITE_FIRST = 'Write what you are looking for first.'
export const SUGGEST_CAUTION = 'Gemini can make mistakes and does not know your health. Check each exercise before you add it, and ask your doctor or physiotherapist if you are unsure.'

export function SuggestExercises(props: SuggestExercisesProps): JSX.Element {
  const [text, setText] = useState('')
  const [asking, setAsking] = useState(false)
  const [status, setStatus] = useState('')
  const [found, setFound] = useState<SuggestedExercise[]>([])
  const [added, setAdded] = useState<string[]>([])

  const ask = async () => {
    if (props.suggest === null) return
    if (text.trim() === '') {
      setStatus(SUGGEST_WRITE_FIRST)
      return
    }
    setAsking(true)
    setStatus('')
    try {
      setFound(await props.suggest(text))
      setAdded([])
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e))
    } finally {
      setAsking(false)
    }
  }

  const add = (exercise: SuggestedExercise) => {
    if (props.onAdd(exercise)) setAdded([...added, exercise.name])
  }

  return (
    <details className="draft-plan">
      <summary>Find exercises with Gemini</summary>
      <p className="hint">{SUGGEST_CAUTION}</p>
      <div className="field">
        <label htmlFor="suggest-exercises">What are you looking for?</label>
        <textarea id="suggest-exercises" rows={3} value={text} onChange={(e) => { setText(e.target.value); setStatus('') }} />
      </div>
      {props.suggest === null ? (
        <p>{SUGGEST_NO_KEY}</p>
      ) : (
        <>
          <button type="button" className="secondary" disabled={asking} onClick={() => { void ask() }}>{asking ? 'Asking…' : 'Ask Gemini'}</button>
          {status !== '' && <p role="status">{status}</p>}
          {found.length > 0 && (
            <div className="draft-result">
              {found.map((exercise) => (
                <div key={exercise.name}>
                  <h2>{exercise.name}</h2>
                  <p className="hint">{props.typeName(exercise.typeId) + (exercise.why !== '' ? ' · ' + exercise.why : '')}</p>
                  {exercise.howTo !== '' && (
                    <ul className="draft-items">
                      {exercise.howTo.split('\n').map((line, i) => <li key={i}>{line}</li>)}
                    </ul>
                  )}
                  {added.includes(exercise.name) ? (
                    <p role="status">Added to your exercises.</p>
                  ) : (
                    <button type="button" onClick={() => add(exercise)}>{'Add ' + exercise.name}</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </details>
  )
}
