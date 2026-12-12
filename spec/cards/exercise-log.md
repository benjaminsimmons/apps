# exercise log.ts

**File:** `src/exercise/log.ts`
**Tests:** `tests/exercise-log.test.ts`
**Depends on:** `src/shared/records.ts`, `src/planner/dates.ts`, `src/exercise/types.ts`, `src/exercise/library.ts`

## Purpose
Logging what was done: the sets of one exercise on one day, each set with the numbers its exercise type counts
(reps, seconds, kilograms or kilometres), and deleting an entry logged by mistake.

## Interface
```ts
import type { Amounts, DateString, ExerciseData } from './types.ts'

/** What the log form gives. */
export interface LogInput {
  date: DateString
  exerciseId: string
  sets: Amounts[]
}

export const LOG_DATE = 'Pick the day you did it.'
export const LOG_AMOUNT = 'Each number must be above 0.'
export const LOG_NO_SETS = 'Fill in at least one set.'
export const NO_LOG = 'That entry no longer exists.'

export function addLog(data: ExerciseData, input: LogInput, now: Date, id: string): ExerciseData
export function deleteLog(data: ExerciseData, id: string, now: Date): ExerciseData
```

## Rules
- **imports**: the file has exactly these value import lines, plus one `import type { … } from './types.ts'` line naming only the types the file uses:
  ```ts
  import { touch } from '../shared/records.ts'
  import { isValidDate } from '../planner/dates.ts'
  import { ExerciseError } from './types.ts'
  import { NO_EXERCISE } from './library.ts'
  ```
- **check-date**: `addLog` throws `new ExerciseError(LOG_DATE)` unless `isValidDate(input.date)`. This is checked first.
- **check-exercise**: then it throws `NO_EXERCISE` when `exerciseId` is not a live exercise.
- **check-sets**: then each set is cleaned: for each measure of the exercise's live type, in the type's order, an `undefined` value is left out and any other value must be a finite number above 0 (`typeof v === 'number' && Number.isFinite(v) && v > 0`), or it throws `LOG_AMOUNT`; values for measures the type does not count are dropped. A set left with no values is dropped. When no set is left (or the exercise's type is not live) it throws `LOG_NO_SETS`.
- **add**: `addLog` appends `{ id, date, exerciseId, sets: the cleaned sets, updatedAt: now.toISOString() }` to `logs`. The same exercise may be logged more than once on one day.
- **delete**: `deleteLog` finds the entry by id in the full list; it throws `NO_LOG` for an id that is unknown or `deleted: true`, otherwise marks it `deleted: true` and touches it with `touch(entry, now)`.

## Out of scope
Progress (`progress.ts`).
