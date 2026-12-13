# exercise draft.ts

**File:** `src/exercise/draft.ts`
**Tests:** `tests/exercise-draft.test.ts`
**Depends on:** `src/exercise/types.ts`, `src/exercise/planItems.ts`, `src/exercise/views.ts`

## Purpose
The optional Gemini step: the question asked when the user wants help drafting or changing a plan (what they
typed, plus their own exercise library), and reading the answer back into plan items with a full check.
Anything that does not fit the library is left out and counted. The user always reviews the draft before it is saved.

## Interface
```ts
import type { ExerciseData, Plan } from './types.ts'
import type { ItemInput } from './planItems.ts'

export interface PlanDraft {
  name: string
  items: ItemInput[]
  /** How many of Gemini's items were left out because they did not fit. */
  skipped: number
}

export const DRAFT_NOTHING = 'Gemini did not give a plan that uses your exercises. Try again, or build the plan by hand.'
export const DRAFT_NAME = 'Plan from Gemini'

export function draftPrompt(text: string, data: ExerciseData, base: Plan | null): string
export function parseDraftReply(reply: string, data: ExerciseData): PlanDraft | null
```

## Rules
- **imports**: the file has exactly these value import lines, plus the two `import type` lines of the Interface:
  ```ts
  import { WEEKDAYS } from './types.ts'
  import { liveExercises, measuresOf } from './views.ts'
  ```
- **prompt**: `draftPrompt(text, data, base)` is these lines joined with `\n`:
  `Help someone plan a week of exercise. Reply with only a JSON object, no other text.`,
  `Use this shape: {"name": a short plan name, "items": [{"day": one of mon, tue, wed, thu, fri, sat, sun, "exercise": an exercise id from the list below, "sets": a whole number from 1 to 20, "target": {a measure the exercise counts: a number above 0}}]}.`,
  `Use only these exercises. Each line is the id, the name, and what it counts:`,
  then one line per exercise of `liveExercises(data)` whose `measuresOf` is not empty: `id + ': ' + name + ' (' + measures.join(', ') + ')'`, for example `squat: Chair squat (reps)`;
  then, only when `base` is not null, `The plan to change:` and `JSON.stringify({ name: base.name, items: base.items.map((i) => ({ day: i.day, exercise: i.exerciseId, sets: i.sets, target: i.target })) })`;
  then `What they asked for:` and `text` trimmed.
- **find-json**: `parseDraftReply(reply, data)` reads the text from the first `{` to the last `}` (so code fences or words around it do not matter) with `JSON.parse`; when there is no such part, it is not JSON, it is not an object (or is null or an array), or its `items` is not an array, it returns `null`.
- **items**: an entry of `items` is kept when it is an object (not null) whose `day` is in `WEEKDAYS` (checked with exactly `WEEKDAYS.find((d) => d === entry.day)`, never `WEEKDAYS.includes(...)`), whose `exercise` is a string with a non-empty `measuresOf(data, exercise)`, and whose `sets` is a whole number from 1 to 20. Check it exactly as `const sets = entry.sets` then `if (typeof sets !== 'number' || !Number.isInteger(sets) || sets < 1 || sets > 20)`; the `typeof` check comes first, because `sets` is `unknown` until then. It is kept as `{ day, exerciseId: exercise, sets, target }`. Every other entry is left out and counted in `skipped`.
- **target**: a kept entry's `target` holds, for each measure of its exercise in order, the value of `entry.target[measure]` when that is a finite number above 0. Anything else is ignored, and a missing or non-object `target` gives `{}`. Read it as `entry.target as Record<string, unknown>` only after checking it is an object that is not null and not an array.
- **name**: `name` is the reply's `name` trimmed and cut to 100 characters when it is a string that is not blank, otherwise `DRAFT_NAME`.
- **empty**: when no entry is kept, it returns `null`.
- **no-any**: never write `any`: read the parsed value as `unknown` and narrow it with `typeof`, `Array.isArray` and `in`.

## Out of scope
Calling Gemini (the page uses `askGemini` from `src/shared/gemini.ts`), saving the plan (`actions.ts`).
