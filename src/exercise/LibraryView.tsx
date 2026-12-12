import type { JSX } from 'react'
import type { Exercise, ExerciseType } from './types.ts'
import { blankExercise, type ExerciseInput } from './library.ts'
import { ExerciseForm } from './ExerciseForm.tsx'
import { SuggestExercises } from './SuggestExercises.tsx'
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

export function LibraryView(props: LibraryViewProps): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Exercises</h1>
      <p className="subtitle">Your exercise library. Each exercise has a type, which says what you count for it.</p>
      {props.exercises.length === 0 ? (
        <p className="empty">No exercises yet. Add one below, or <a href="#/exercise/templates">start from a template</a>.</p>
      ) : (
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
      {props.types.length === 0 ? (
        <p className="empty">Add an exercise type first, under <a href="#/exercise/types">Exercise types</a>.</p>
      ) : (
        <>
          <ExerciseForm 
            idPrefix="new-exercise" 
            start={blankExercise(props.types[0].id)} 
            types={props.types} 
            submitLabel="Add exercise" 
            onSave={props.onAdd} 
            resetOnSave={true} 
            writeHowTo={props.writeHowTo} 
          />
          {props.suggest !== null && (
            <SuggestExercises 
              suggest={props.suggest} 
              typeName={props.typeName} 
              onAdd={props.onAddSuggested} 
            />
          )}
        </>
      )}
    </section>
  )
}
