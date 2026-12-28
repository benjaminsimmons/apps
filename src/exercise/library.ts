import { touch } from '../shared/records.ts'
import { ExerciseError, MEASURES } from './types.ts'
import type { ExerciseData, ExerciseLink, Measure } from './types.ts'
import { withLinks } from './links.ts'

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
  /** Its links as typed. Left out to leave them as they are. */
  links?: ExerciseLink[]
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

export function blankExercise(typeId: string): ExerciseInput {
  return { name: '', typeId, howTo: '' }
}

export function addType(data: ExerciseData, input: TypeInput, now: Date, id: string): ExerciseData {
  const trimmedName = input.name.trim()
  if (trimmedName === '') {
    throw new ExerciseError(TYPE_NAME_BLANK)
  }

  const liveTypes = data.types.filter((t) => !t.deleted)
  if (liveTypes.some((t) => t.name.toLowerCase() === trimmedName.toLowerCase())) {
    throw new ExerciseError(TYPE_NAME_TAKEN)
  }

  const measures = MEASURES.filter((m) => input.measures.includes(m))
  if (measures.length === 0) {
    throw new ExerciseError(TYPE_NO_MEASURE)
  }

  const newType = {
    id,
    name: trimmedName,
    measures,
    updatedAt: now.toISOString(),
  }

  return {
    ...data,
    types: [...data.types, newType],
  }
}

export function deleteType(data: ExerciseData, id: string, now: Date): ExerciseData {
  const typeIndex = data.types.findIndex((t) => t.id === id)
  if (typeIndex === -1 || data.types[typeIndex].deleted) {
    throw new ExerciseError(NO_TYPE)
  }

  const liveExercises = data.exercises.filter((e) => !e.deleted)
  if (liveExercises.some((e) => e.typeId === id)) {
    throw new ExerciseError(TYPE_IN_USE)
  }

  const updatedType = { ...data.types[typeIndex], deleted: true }
  const touchedType = touch(updatedType, now)

  return {
    ...data,
    types: data.types.map((t, i) => i === typeIndex ? touchedType : t),
  }
}

export function addExercise(data: ExerciseData, input: ExerciseInput, now: Date, id: string): ExerciseData {
  const trimmedName = input.name.trim()
  if (trimmedName === '') {
    throw new ExerciseError(EXERCISE_NAME_BLANK)
  }

  if (trimmedName.length > 100) {
    throw new ExerciseError(EXERCISE_NAME_LONG)
  }

  const liveExercises = data.exercises.filter((e) => !e.deleted)
  if (liveExercises.some((e) => e.name.toLowerCase() === trimmedName.toLowerCase())) {
    throw new ExerciseError(EXERCISE_NAME_TAKEN)
  }

  const type = data.types.find((t) => t.id === input.typeId && !t.deleted)
  if (!type) {
    throw new ExerciseError(NO_TYPE)
  }

  const newExercise = withLinks({
    id,
    name: trimmedName,
    typeId: input.typeId,
    howTo: input.howTo.trim(),
    updatedAt: now.toISOString(),
  }, input.links)

  return {
    ...data,
    exercises: [...data.exercises, newExercise],
  }
}

export function updateExercise(data: ExerciseData, id: string, input: ExerciseInput, now: Date): ExerciseData {
  const exerciseIndex = data.exercises.findIndex((e) => e.id === id)
  if (exerciseIndex === -1 || data.exercises[exerciseIndex].deleted) {
    throw new ExerciseError(NO_EXERCISE)
  }

  const trimmedName = input.name.trim()
  if (trimmedName === '') {
    throw new ExerciseError(EXERCISE_NAME_BLANK)
  }

  if (trimmedName.length > 100) {
    throw new ExerciseError(EXERCISE_NAME_LONG)
  }

  const liveExercises = data.exercises.filter((e) => !e.deleted)
  if (liveExercises.some((e) => e.name.toLowerCase() === trimmedName.toLowerCase() && e.id !== id)) {
    throw new ExerciseError(EXERCISE_NAME_TAKEN)
  }

  const type = data.types.find((t) => t.id === input.typeId && !t.deleted)
  if (!type) {
    throw new ExerciseError(NO_TYPE)
  }

  const updatedExercise = withLinks({
    ...data.exercises[exerciseIndex],
    name: trimmedName,
    typeId: input.typeId,
    howTo: input.howTo.trim(),
  }, input.links)

  const touchedExercise = touch(updatedExercise, now)

  return {
    ...data,
    exercises: data.exercises.map((e, i) => i === exerciseIndex ? touchedExercise : e),
  }
}

export function deleteExercise(data: ExerciseData, id: string, now: Date): ExerciseData {
  const exerciseIndex = data.exercises.findIndex((e) => e.id === id)
  if (exerciseIndex === -1 || data.exercises[exerciseIndex].deleted) {
    throw new ExerciseError(NO_EXERCISE)
  }

  const updatedExercise = { ...data.exercises[exerciseIndex], deleted: true }
  const touchedExercise = touch(updatedExercise, now)

  const updatedPlans = data.plans.map((plan) => {
    const planItems = plan.items.filter((item) => item.exerciseId !== id)
    if (planItems.length === plan.items.length) {
      return plan
    }
    return touch({ ...plan, items: planItems }, now)
  })

  return {
    ...data,
    exercises: data.exercises.map((e, i) => i === exerciseIndex ? touchedExercise : e),
    plans: updatedPlans,
  }
}
