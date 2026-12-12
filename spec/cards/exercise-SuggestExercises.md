# exercise SuggestExercises.tsx

**File:** `src/exercise/SuggestExercises.tsx`
**Tests:** `tests/exercise-SuggestExercises.test.tsx`
**Depends on:** `src/exercise/suggest.ts`

## Purpose
A folded panel on the Exercises page: describe what you want (for example "a safe alternative to sit-ups for an
over-50, working the same core muscles"), Gemini suggests up to five exercises, each with its type, why it fits
and how to do it, and each can be added to the library with one button after checking it. Part of #268 (Exercise
planner: Gemini suggests exercises to add, with how to do them).

## Interface
```ts
import type { JSX } from 'react'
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

export function SuggestExercises(props: SuggestExercisesProps): JSX.Element
```

## Rules
- **panel**: a `<details className="draft-plan">` with `<summary>` reading `Find exercises with Gemini`, then `<p className="hint">` reading `SUGGEST_CAUTION`, then a `<div className="field">` with `<label htmlFor="suggest-exercises">` reading `What are you looking for?` and `<textarea id="suggest-exercises" rows={3}>`.
- **no-key**: when `suggest` is null, a `<p>` reading `SUGGEST_NO_KEY` comes after the box instead of the button.
- **ask**: otherwise a `<button type="button" className="secondary">` reading `Ask Gemini`, or `Asking…` and disabled while waiting. With an empty trimmed box it asks nothing and shows `SUGGEST_WRITE_FIRST`; otherwise it calls `suggest(text)` and shows the exercises. A rejection shows the error's message. Messages are a `<p role="status">` after the button. Asking again replaces the exercises shown.
- **results**: the exercises show in a `<div className="draft-result">`, each as an `<h2>` with its name, a `<p className="hint">` reading `typeName(typeId)` then, when `why` is not empty, ` · ` + `why`, then, when `howTo` is not empty, a `<ul className="draft-items">` with one `<li>` per line of `howTo`; then `<button type="button">` reading `Add ` + the exercise's name.
- **add**: pressing it calls `onAdd(exercise)`; when that returns true the button is replaced by `<p role="status">` reading `Added to your exercises.` for that exercise only. When it returns false the button stays (the page shows the app's message).

## Shape
The whole file, exactly:
```tsx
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
```

## Out of scope
Asking Gemini and reading its reply (`suggest.ts` and the app), saving (the `addExercise` action).
