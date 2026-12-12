# exercise planItems.ts

**File:** `src/exercise/planItems.ts`
**Tests:** `tests/exercise-planItems.test.ts`
**Depends on:** `src/shared/records.ts`, `src/exercise/types.ts`, `src/exercise/library.ts`, `src/exercise/plans.ts`

## Purpose
What is in a plan: an exercise on a day of the week, with how many sets and a target for each set. Adding and
removing one, and replacing them all at once (used when the user accepts a plan Gemini drafted). Every function
takes the data and returns new data; a mistake throws an `ExerciseError`.

## Interface
```ts
import type { Amounts, ExerciseData, Weekday } from './types.ts'

/** What the add-exercise form, or a checked Gemini draft, gives. */
export interface ItemInput {
  day: Weekday
  exerciseId: string
  sets: number
  target: Amounts
}

export const ITEM_SETS = 'Sets must be a whole number from 1 to 20.'
export const ITEM_TARGET = 'A target must be a number above 0.'
export const NO_ITEM = 'That exercise is no longer in the plan.'
export const PLAN_EMPTY = 'A plan needs at least one exercise.'

export function checkItem(data: ExerciseData, input: ItemInput): ItemInput
export function addPlanItem(data: ExerciseData, planId: string, input: ItemInput, now: Date, id: string): ExerciseData
export function removePlanItem(data: ExerciseData, planId: string, itemId: string, now: Date): ExerciseData
export function replacePlanItems(data: ExerciseData, planId: string, inputs: ItemInput[], now: Date, makeId: () => string): ExerciseData
```

## Rules
- **imports**: the file has exactly these value import lines, plus one `import type { … } from './types.ts'` line naming only the types the file uses (from `Amounts`, `ExerciseData`, `Measure`, `Plan`, `Weekday`):
  ```ts
  import { touch } from '../shared/records.ts'
  import { ExerciseError } from './types.ts'
  import { NO_EXERCISE } from './library.ts'
  import { NO_PLAN } from './plans.ts'
  ```
- **check-exercise**: `checkItem` throws `new ExerciseError(NO_EXERCISE)` when `exerciseId` is not a live exercise (unknown, or `deleted: true`). This is checked first.
- **check-sets**: then it throws `ITEM_SETS` unless `Number.isInteger(input.sets)` and it is from 1 to 20.
- **check-target**: then, for each measure of the exercise's live type, in the type's order, a target that is `undefined` is left out; any other value must be a finite number above 0 (`typeof v === 'number' && Number.isFinite(v) && v > 0`), or it throws `ITEM_TARGET`. Targets for measures the type does not count are dropped. When the exercise's type is not live, every target is dropped. Exactly:
  ```ts
  const type = data.types.find((t) => t.id === exercise.typeId && !t.deleted)
  const target: Amounts = {}
  for (const measure of type ? type.measures : []) {
    const v = input.target[measure]
    if (v === undefined) continue
    if (!(typeof v === 'number' && Number.isFinite(v) && v > 0)) throw new ExerciseError(ITEM_TARGET)
    target[measure] = v
  }
  ```
- **clean**: `checkItem` gives a new `{ day, exerciseId, sets, target }` with the kept targets. Example: an item for the `Weights` type (reps, kilograms) with target `{ kilograms: 5, seconds: 30 }` gives target `{ kilograms: 5 }`.
- **by-id**: every change finds its plan by id in the full list (`data.plans.map((p) => p.id === planId ? … : p)`). Each function throws `NO_PLAN` for a plan id that is unknown or deleted, checked before anything else.
- **add**: `addPlanItem` appends `{ id, ...checkItem(data, input) }` to the plan's items and touches the plan with `touch(plan, now)`.
- **remove**: `removePlanItem` throws `NO_ITEM` when the plan has no item with that id; otherwise it removes it and touches the plan.
- **replace**: `replacePlanItems` throws `PLAN_EMPTY` when `inputs` is empty; it checks every input with `checkItem` before anything changes, then sets the plan's items to the checked inputs, in order, each with `id: makeId()`, and touches the plan.

## Out of scope
Making and naming plans (`plans.ts`), reading Gemini's answer (`draft.ts`).
