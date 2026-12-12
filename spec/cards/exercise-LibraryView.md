# exercise LibraryView.tsx

**File:** `src/exercise/LibraryView.tsx`
**Tests:** `tests/exercise-LibraryView.test.tsx`
**Depends on:** `src/exercise/types.ts`, `src/exercise/library.ts`, `src/exercise/ExerciseForm.tsx`, `src/exercise/views.ts`, `src/exercise/suggest.ts`, `src/exercise/SuggestExercises.tsx`

## Purpose
The exercise library: every exercise as a link to its page, with its type, and the form to add a new one.

## Interface
```ts
import type { JSX } from 'react'
import type { Exercise, ExerciseType } from './types.ts'
import type { ExerciseInput } from './library.ts'
import type { SuggestedExercise } from './suggest.ts'

export interface LibraryViewProps {
  /** Already in order (`liveExercises`). */
  exercises: Exercise[]
  /** The live types, in order (`liveTypes`). */
  types: ExerciseType[]
  /** The name of a type, or `''` when it is gone. */
  typeName: (typeId: string) => string
  /** True when the exercise was added. */
  onAdd: (input: ExerciseInput) => boolean
  /** Asks Gemini to write how to do an exercise; null when there is no Gemini key (`ExerciseForm`'s `writeHowTo`). */
  writeHowTo: ((name: string, typeId: string) => Promise<string>) | null
  /** Asks Gemini for exercises; null when there is no Gemini key. */
  suggest: ((text: string) => Promise<SuggestedExercise[]>) | null
  /** True when the suggested exercise was added. */
  onAddSuggested: (exercise: SuggestedExercise) => boolean
}

export function LibraryView(props: LibraryViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Exercises` and `<p className="subtitle">` reading `Your exercise library. Each exercise has a type, which says what you count for it.`
- **empty**: with no exercises, a `<p className="empty">` reading `No exercises yet. Add one below, or ` followed by `<a href="#/exercise/templates">start from a template</a>` and `.`
- **list**: otherwise a `<ul className="exercise-list">` with one `<li>` per exercise, in the order given, holding one link to `'#/exercise/library/' + encodeURIComponent(exercise.id)` with `<span className="name">` with its name and `<span className="count">` with `typeName(exercise.typeId)`.
- **add**: then `<h2>` reading `Add an exercise` and `<ExerciseForm idPrefix="new-exercise" start={blankExercise(types[0].id)} types={types} submitLabel="Add exercise" onSave={onAdd} resetOnSave={true} writeHowTo={writeHowTo} />`.
- **suggest**: when there is at least one type, right after the form, `<SuggestExercises suggest={props.suggest} typeName={props.typeName} onAdd={props.onAddSuggested} />` (#268 (Exercise planner: Gemini suggests exercises to add, with how to do them)). It is shown whether or not there is a Gemini key: with `suggest` null the panel itself says how to add a key, so never wrap it in a `suggest !== null` check. With no types it is not shown, since every suggestion needs one of your types.
- **write-how-to**: `writeHowTo` goes to the form unchanged, so with a Gemini key the form shows `Write with Gemini` (#263 (Exercise planner: how-to descriptions, filled in by Gemini)).
- **no-types**: when there are no types, instead of the form, `<p className="empty">` reading `Add an exercise type first, under ` followed by `<a href="#/exercise/types">Exercise types</a>` and `.`

## Shape
```tsx
import type { JSX } from 'react'
import type { Exercise, ExerciseType } from './types.ts'
import { blankExercise, type ExerciseInput } from './library.ts'
import { ExerciseForm } from './ExerciseForm.tsx'
import { SuggestExercises } from './SuggestExercises.tsx'
import type { SuggestedExercise } from './suggest.ts'

<section aria-labelledby="view-title">
  <h1 id="view-title">Exercises</h1>
  <p className="subtitle">Your exercise library. Each exercise has a type, which says what you count for it.</p>
  {props.exercises.length === 0 ? <p className="empty">No exercises yet. Add one below, or <a href="#/exercise/templates">start from a template</a>.</p> : (
    <ul className="exercise-list">
      {props.exercises.map((e) => (
        <li key={e.id}>
          <a href={'#/exercise/library/' + encodeURIComponent(e.id)}>
            <span className="name">{e.name}</span>
            <span className="count">{props.typeName(e.typeId)}</span>
          </a>
        </li>
      ))}
    </ul>
  )}
  <h2>Add an exercise</h2>
  {props.types.length === 0
    ? <p className="empty">Add an exercise type first, under <a href="#/exercise/types">Exercise types</a>.</p>
    : (
      <>
        <ExerciseForm idPrefix="new-exercise" start={blankExercise(props.types[0].id)} types={props.types} submitLabel="Add exercise" onSave={props.onAdd} resetOnSave={true} writeHowTo={props.writeHowTo} />
        <SuggestExercises suggest={props.suggest} typeName={props.typeName} onAdd={props.onAddSuggested} />
      </>
    )}
</section>
```

## Out of scope
Changing or deleting an exercise (its own page does that).
