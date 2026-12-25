# exercise types.ts

**File:** `src/exercise/types.ts`
**Tests:** `tests/exercise-types.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/dates.ts`, `src/shared/savedPages.ts`

## Purpose
The shapes of the Exercise planner's saved data: exercise types (what an exercise counts), the exercises, the
weekly plans built from them, and the sets logged. Kept as four flat lists so each record merges on its own
across devices. What an exercise counts is data, so the app works for any kind of exercise plan.

## Interface
```ts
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
  /** What it needs, such as `dumbbells` or `a chair`. Left out when not given. */
  equipment?: string
  /** Muscles worked, in the order written, such as `legs`. Left out when not given. */
  muscles?: string[]
  /** A link to a video showing how to do it. Left out when not given. */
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
  description: string
  types: ExerciseType[]
  exercises: Exercise[]
  plan: { name: string; items: PlanItem[] }
}

/** An error whose message is shown to the user as it is. */
export class ExerciseError extends Error {}

export function emptyExerciseData(): ExerciseData
```

## Rules
- **imports**: the file's only import lines are exactly `import type { Rec } from '../shared/records.ts'`, `import type { DateString } from '../shared/dates.ts'` and `import type { SavedPage } from '../shared/savedPages.ts'`, as in the Interface. `DateString` is passed on with `export type { DateString }`; the file never declares its own `type DateString`.
- **empty**: `emptyExerciseData()` gives `{ version: 1, types: [], exercises: [], plans: [], logs: [] }` (no `pages`), a new object each call.
- **error**: `ExerciseError` extends `Error`; `new ExerciseError('x').message` is `'x'` and it is `instanceof Error`.
- **constants**: `MEASURES`, `MEASURE_LABELS`, `MEASURE_UNITS`, `WEEKDAYS` and `WEEKDAY_LABELS` are exactly as in the Interface.

## Out of scope
Any logic beyond `emptyExerciseData`.
