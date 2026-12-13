# exercise ExerciseTools.tsx

**File:** `src/exercise/ExerciseTools.tsx`
**Tests:** `tests/exercise-ExerciseTools.test.tsx`
**Depends on:** `src/exercise/types.ts`, `src/exercise/library.ts`, `src/exercise/ExerciseForm.tsx`, `src/exercise/views.ts`

## Purpose
"Change this exercise" on an exercise's page: change its name, type or how-to text, or delete it with a second
click to confirm. Deleting takes it out of every plan and keeps what was logged.

## Interface
```ts
import type { JSX } from 'react'
import type { Exercise, ExerciseType } from './types.ts'
import type { ExerciseInput } from './library.ts'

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

export function ExerciseTools(props: ExerciseToolsProps): JSX.Element
```

## Rules
- **details**: a `<details className="list-tools">` with `<summary>` reading `Change this exercise`.
- **form**: inside, `<ExerciseForm idPrefix="edit-exercise" start={{ name: exercise.name, typeId: exercise.typeId, howTo: exercise.howTo }} types={types} submitLabel="Save changes" onSave={save} resetOnSave={false} writeHowTo={writeHowTo} />`.
- **write-how-to**: `writeHowTo` goes to the form unchanged, so with a Gemini key the form shows `Write with Gemini` (#263 (Exercise planner: how-to descriptions, filled in by Gemini)).
- **saved**: `save` calls `onSave(input)`; when that returns true, a `<p role="status">` after the form reads `Changes saved.`; it returns what `onSave` returned.
- **delete-confirm**: then a `<div className="list-delete">` holding a `type="button"` button `Delete exercise` with `className="danger"`. Clicking it shows instead a `<p>` reading `Delete this exercise? It comes out of every plan. Your logged sets are kept.`, a `danger` button `Yes, delete this exercise` that calls `onDelete`, and a `secondary` button `Keep it` that brings `Delete exercise` back. All three are `type="button"`.

## Shape
```tsx
import { useState, type JSX } from 'react'
import type { Exercise, ExerciseType } from './types.ts'
import type { ExerciseInput } from './library.ts'
import { ExerciseForm } from './ExerciseForm.tsx'

export function ExerciseTools(props: ExerciseToolsProps): JSX.Element {
  const [saved, setSaved] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const e = props.exercise
  const save = (input: ExerciseInput): boolean => {
    const ok = props.onSave(input)
    setSaved(ok)
    return ok
  }
  return (
    <details className="list-tools">
      <summary>Change this exercise</summary>
      <ExerciseForm idPrefix="edit-exercise" start={{ name: e.name, typeId: e.typeId, howTo: e.howTo }} types={props.types} submitLabel="Save changes" onSave={save} resetOnSave={false} writeHowTo={props.writeHowTo} />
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
```

## Out of scope
Going to the library after a delete (the page does that).
