# exercise send.ts

**File:** `src/exercise/send.ts`
**Tests:** `tests/exercise-send.test.ts`
**Depends on:** `src/exercise/types.ts`

## Purpose
Makes the file someone sends when they share exercises or plans: an ordinary Exercise planner file holding only what
they ticked and what it needs to make sense, so it fits the published schema and the person receiving it reads it with
the usual checks (#316 (Apps: send items to someone, and let them choose which to import)). Logs never travel.

## Interface
```ts
import type { ExerciseData } from './types.ts'

export interface SendChoice {
  exerciseIds: string[]
  planIds: string[]
}

export function sendData(data: ExerciseData, choice: SendChoice): ExerciseData

/** The file's name, such as `2 plans and 3 exercises from Ben.json`. */
export function sendName(sent: ExerciseData, from: string): string
```

## Rules
- **send-plans**: `plans` are the live plans (not `deleted: true`) whose id is in `choice.planIds`, in the order of `data.plans`, each copied whole except `active`, which is set to `false` so a received plan does not start showing on Today by itself.
- **send-exercises**: `exercises` are the live exercises whose id is in `choice.exerciseIds` or is the `exerciseId` of any item of a sent plan, in the order of `data.exercises`, each copied whole.
- **send-types**: `types` are the live types used by a sent exercise (`typeId`), in the order of `data.types`.
- **send-rest**: `version` is `1` and `logs` is `[]`. Ids not found, and deleted records, are left out.
- **send-name**: counts the sent plans and exercises: `1 plan`, `2 plans`, `1 exercise`, `3 exercises`, joined with ` and ` when both are above 0 (plans first), then ` from ` + `from.trim()` when that is not empty, then `.json`. Examples: `2 plans and 3 exercises from Ben.json`, `1 exercise.json`. With nothing sent the counts read `Nothing`, so `Nothing from Ben.json` or `Nothing.json`.

## Shape
```ts
export function sendName(sent: ExerciseData, from: string): string {
  const parts: string[] = []
  const plans = sent.plans.length
  const exercises = sent.exercises.length
  if (plans > 0) parts.push(plans === 1 ? '1 plan' : plans + ' plans')
  if (exercises > 0) parts.push(exercises === 1 ? '1 exercise' : exercises + ' exercises')
  const counts = parts.length === 0 ? 'Nothing' : parts.join(' and ')
  const name = from.trim()
  return counts + (name === '' ? '' : ' from ' + name) + '.json'
}
```

## Out of scope
Choosing what to send, sending the file, reading a received file (the app's usual `parseJson` does that).
