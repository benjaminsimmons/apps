import type { Rec } from '../shared/records.ts'
import type { DateString } from '../shared/dates.ts'

/** A calendar day written YYYY-MM-DD, declared once in `src/shared/dates.ts` and passed on here. */
export type { DateString }

/** What a set can count. A set is one row of a log, so the number of sets is never a measure itself. */
export type Measure = 'reps' | 'seconds' | 'kilograms' | 'kilometres'

export const MEASURES: Measure[] = ['reps', 'seconds', 'kilograms', 'kilometres']

export const MEASURE_LABELS: Record<Measure, string> = {
  reps: 'Reps', seconds: 'Seconds', kilograms: 'Kilograms', kilometres: 'Kilometres',
}

/** Written after a number: `10 reps`, `30 s`, `5 kg`, `2 km`. */
export const MEASURE_UNITS: Record<Measure, string> = {
  reps: 'reps', seconds: 's', kilograms: 'kg', kilometres: 'km',
}

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export const WEEKDAYS: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday',
}

/** One set's numbers, or a target: a number for some of the measures an exercise type counts. */
export type Amounts = Partial<Record<Measure, number>>

export interface ExerciseType extends Rec {
  name: string
  /** What a set of this type counts, in `MEASURES` order, at least one. The first is the one progress is judged by. */
  measures: Measure[]
}

export interface Exercise extends Rec {
  name: string
  typeId: string
  /** How to do it, in plain words; lines are separated by `\n`. `''` when not written. */
  howTo: string
}

export interface PlanItem {
  id: string
  day: Weekday
  exerciseId: string
  /** How many sets, a whole number from 1 to 20. */
  sets: number
  /** The target for each set; a measure left out has no target. */
  target: Amounts
}

export interface Plan extends Rec {
  name: string
  /** True when the plan's exercises show on the Today page. Several plans may be in use at once. */
  active: boolean
  items: PlanItem[]
}

export interface LogEntry extends Rec {
  date: DateString
  exerciseId: string
  /** One `Amounts` per set done, in order, at least one. */
  sets: Amounts[]
}

export interface ExerciseData {
  version: 1
  types: ExerciseType[]
  exercises: Exercise[]
  plans: Plan[]
  logs: LogEntry[]
}

/** A ready-made plan a user can copy: the types and exercises it needs, and the plan itself. */
export interface Template {
  id: string
  name: string
  description: string
  types: ExerciseType[]
  exercises: Exercise[]
  plan: { name: string; items: PlanItem[] }
}

/** An error whose message is shown to the user as it is. */
export class ExerciseError extends Error {}

export function emptyExerciseData(): ExerciseData {
  return { version: 1, types: [], exercises: [], plans: [], logs: [] }
}
