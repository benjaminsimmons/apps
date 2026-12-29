import type { Amounts, Exercise, ExerciseType, PlanItem, Weekday } from './types.ts'

/** The `updatedAt` of every record in the templates. Copies are stamped with the time they are made. */
export const STARTER_STAMP = '2026-12-01T00:00:00.000Z'

export const IN_REPS: ExerciseType = { id: 'starter-reps', name: 'Counted in reps', measures: ['reps'], updatedAt: STARTER_STAMP }
export const HELD: ExerciseType = { id: 'starter-hold', name: 'Held for seconds', measures: ['seconds'], updatedAt: STARTER_STAMP }
export const TIMED: ExerciseType = { id: 'starter-timed', name: 'Done for a time', measures: ['seconds'], updatedAt: STARTER_STAMP }
export const WITH_WEIGHT: ExerciseType = { id: 'starter-weight', name: 'Reps with a weight', measures: ['reps', 'kilograms'], updatedAt: STARTER_STAMP }

/** An exercise for a template, its how-to given line by line. */
export function move(id: string, name: string, type: ExerciseType, howTo: string[], more: Pick<Exercise, 'equipment' | 'links'> = {}): Exercise {
  return { id, name, typeId: type.id, howTo: howTo.join('\n'), ...more, updatedAt: STARTER_STAMP }
}

export interface Planned {
  exerciseId: string
  sets: number
  target: Amounts
}

/** The same exercises on each of these days. */
export function onDays(days: Weekday[], routine: Planned[]): PlanItem[] {
  return days.flatMap((day) => routine.map((r) => ({ id: day + '-' + r.exerciseId, day, exerciseId: r.exerciseId, sets: r.sets, target: { ...r.target } })))
}
