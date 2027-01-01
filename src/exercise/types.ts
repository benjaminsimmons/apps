import type { Rec } from '../shared/records.ts'
import type { DateString } from '../shared/dates.ts'
import type { SavedPage } from '../shared/savedPages.ts'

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

/** Shown by a box that takes seconds, since long times read as minutes. */
export const SECONDS_HINT = 'For minutes, type the seconds: 10 minutes is 600.'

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

/** A web page about an exercise, such as a video showing how to do it. */
export interface ExerciseLink {
  url: string
  /** What to call it. Left out when not given; the website's name shows instead. */
  name?: string
}

export interface Exercise extends Rec {
  name: string
  typeId: string
  /** How to do it, in plain words; lines are separated by `\n`. `''` when not written. */
  howTo: string
  /** What it needs, such as `dumbbells` or `a chair`. Left out when not given. */
  equipment?: string
  /** Muscles worked, in the order written, such as `legs`. Left out when not given. */
  muscles?: string[]
  /** Web pages about it, in the order added. Left out when there are none. */
  links?: ExerciseLink[]
  /** The older way to give one link, to a video. Still read; saving the exercise's links puts it in `links`. */
  videoUrl?: string
  /** The person's own notes. Left out when not given. */
  notes?: string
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
  /** What the plan is for, such as `stronger knees`. Left out when not given. */
  goal?: string
  /** The day the plan starts. Left out when not given. */
  start?: DateString
  /** The prompt that built the plan, kept so it can be edited and run again. Left out when the plan was made by hand. */
  prompt?: string
}

export interface LogEntry extends Rec {
  date: DateString
  exerciseId: string
  /** One `Amounts` per set done, in order, at least one. */
  sets: Amounts[]
  /** How hard it felt, a whole number from 1 (very easy) to 10 (as hard as possible). Left out when not given. */
  effort?: number
  /** The person's own notes on the session. Left out when not given. */
  notes?: string
}

export interface ExerciseData {
  version: 1
  types: ExerciseType[]
  exercises: Exercise[]
  plans: Plan[]
  logs: LogEntry[]
  /** Web pages Gemini built that were kept, from `../shared/savedPages.ts`. Missing in files saved before pages could be kept. */
  pages?: SavedPage[]
}

/** A ready-made plan a user can copy: the types and exercises it needs, and the plan itself. */
export interface Template {
  id: string
  name: string
  /** Who it suits, as a sentence. */
  whoFor: string
  description: string
  /** What to check before using it, when the page's own caution is not enough. */
  caution?: string
  types: ExerciseType[]
  exercises: Exercise[]
  plan: { name: string; items: PlanItem[] }
}

/** An error whose message is shown to the user as it is. */
export class ExerciseError extends Error {}

export function emptyExerciseData(): ExerciseData {
  return { version: 1, types: [], exercises: [], plans: [], logs: [] }
}
