# exercise library.ts

**File:** `src/exercise/library.ts`
**Tests:** `tests/exercise-library.test.ts`
**Depends on:** `src/shared/records.ts`, `src/exercise/types.ts`

## Purpose
The exercise library: adding and deleting exercise types (what an exercise counts), and adding, changing and
deleting exercises. Every function takes the data and returns new data; it never changes what it was given.
A mistake throws an `ExerciseError` whose message is shown to the user.

## Interface
```ts
import type { ExerciseData, Measure } from './types.ts'

/** What the exercise type form gives. */
export interface TypeInput {
  name: string
  measures: Measure[]
}

/** What the exercise form gives. */
export interface ExerciseInput {
  name: string
  typeId: string
  howTo: string
}

export const TYPE_NAME_BLANK = 'Give the type a name.'
export const TYPE_NAME_TAKEN = 'There is already a type with that name.'
export const TYPE_NO_MEASURE = 'Tick at least one thing to count.'
export const NO_TYPE = 'That exercise type no longer exists.'
export const TYPE_IN_USE = 'An exercise uses this type. Change or delete that exercise first.'
export const EXERCISE_NAME_BLANK = 'Give the exercise a name.'
export const EXERCISE_NAME_LONG = 'Keep the exercise name under 100 characters.'
export const EXERCISE_NAME_TAKEN = 'There is already an exercise with that name.'
export const NO_EXERCISE = 'That exercise no longer exists.'

export function blankExercise(typeId: string): ExerciseInput
export function addType(data: ExerciseData, input: TypeInput, now: Date, id: string): ExerciseData
export function deleteType(data: ExerciseData, id: string, now: Date): ExerciseData
export function addExercise(data: ExerciseData, input: ExerciseInput, now: Date, id: string): ExerciseData
export function updateExercise(data: ExerciseData, id: string, input: ExerciseInput, now: Date): ExerciseData
export function deleteExercise(data: ExerciseData, id: string, now: Date): ExerciseData
```

## Rules
- **imports**: the file imports only from `../shared/records.ts` and `./types.ts`. `ExerciseError` and `MEASURES` are value imports from `./types.ts` (`ExerciseError` is thrown with `new`); types may come on the same line with `type` before each, or on their own `import type` line. For example:
  ```ts
  import { touch } from '../shared/records.ts'
  import { ExerciseError, MEASURES } from './types.ts'
  ```
- **blank**: `blankExercise(typeId)` gives `{ name: '', typeId, howTo: '' }`, a new object each call.
- **type-name**: `addType` trims the name; a blank name throws `new ExerciseError(TYPE_NAME_BLANK)`; a name that another live type (not `deleted: true`) has, compared in lower case, throws `TYPE_NAME_TAKEN`. These are checked in that order, before the measures.
- **type-measures**: the measures saved are `MEASURES.filter((m) => input.measures.includes(m))`, so they are in `MEASURES` order, each once. When that is empty it throws `TYPE_NO_MEASURE`.
- **add-type**: `addType` appends `{ id, name: trimmed name, measures, updatedAt: now.toISOString() }` to `types`.
- **delete-type**: `deleteType` throws `NO_TYPE` for an id that is unknown or deleted, then `TYPE_IN_USE` when any live exercise has that `typeId`; otherwise it marks the type `deleted: true` and touches it with `touch(type, now)`.
- **exercise-name**: `addExercise` and `updateExercise` check, in this order: the name is trimmed and must not be blank (`EXERCISE_NAME_BLANK`); it must be at most 100 characters (`EXERCISE_NAME_LONG`); no other live exercise may have the same name, compared in lower case (`EXERCISE_NAME_TAKEN`; for `updateExercise` the exercise itself does not count). Then `typeId` must be a live type (`NO_TYPE`).
- **add-exercise**: `addExercise` appends `{ id, name: trimmed name, typeId, howTo: input.howTo.trim(), updatedAt: now.toISOString() }` to `exercises`.
- **by-id**: every change finds its record by id in the full list (`data.exercises.map((e) => e.id === id ? … : e)`), never by its position in a filtered list. `updateExercise` and `deleteExercise` throw `NO_EXERCISE` for an id that is unknown or deleted, checked before anything else.
- **update-exercise**: `updateExercise` sets the trimmed name, the `typeId` and the trimmed `howTo`, and touches the exercise.
- **delete-exercise**: `deleteExercise` marks the exercise `deleted: true` and touches it. Every live plan with an item for that exercise loses those items and is touched; every other plan stays the same object. Logged sets are kept.

## Out of scope
Plans (`plans.ts`, `planItems.ts`), logs (`log.ts`), sorting (`views.ts`).
