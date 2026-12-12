# exercise suggest.ts

**File:** `src/exercise/suggest.ts`
**Tests:** `tests/exercise-suggest.test.ts`
**Depends on:** `src/exercise/types.ts`, `src/exercise/library.ts`, `src/exercise/views.ts`, `src/exercise/howTo.ts`

## Purpose
What the Exercise planner asks Gemini when someone describes the exercises they want (for example "a safe
alternative to sit-ups for an over-50, working the same core muscles"), and how the reply becomes exercises, each
with one of the user's exercise types, a line on why it fits, and a how-to, ready to check and add. Part of #268
(Exercise planner: Gemini suggests exercises to add, with how to do them).

## Interface
```ts
import type { ExerciseData } from './types.ts'
import type { ExerciseInput } from './library.ts'

export interface SuggestedExercise extends ExerciseInput {
  /** One sentence on why it suits what was asked for. */
  why: string
}

export const SUGGEST_NOTHING = 'Gemini did not suggest any new exercises. Try asking another way.'
export const SUGGEST_MAX = 5

export function suggestPrompt(text: string, data: ExerciseData): string
/** The new exercises in the reply, or null when there are none. */
export function parseSuggestReply(reply: string, data: ExerciseData): SuggestedExercise[] | null
```

## Rules
- **prompt**: `suggestPrompt` gives the lines in the Shape joined with `'\n'`: what to reply with; the JSON shape; safety; the user's live types from `liveTypes(data)`, each as its name and `counted in` its measures joined with ` and `; the names of the live exercises from `liveExercises(data)` so Gemini suggests different ones (or that there are none yet); then `What they asked for:` and the trimmed text.
- **parse**: `parseSuggestReply` reads the JSON array between the first `[` and the last `]`; when there is none, or it does not parse, or it is not an array, it gives null.
- **exercises**: each entry that is an object with a `name` string, trimmed and cut to 100 characters, not empty, and not the name of a live exercise or of an earlier suggestion (ignoring case), and whose `type` is the name of a live type (ignoring case), becomes a suggestion with that type's id, up to `SUGGEST_MAX`. Anything else is skipped.
- **why-howto**: `why` is the trimmed string cut to 300 characters, or `''`. `howTo` is `parseHowTo` (from `howTo.ts`) of the entry's `howTo`: an array has its string items joined with `'\n'`; a string is used as it is; anything else gives `''`.
- **nothing**: when no suggestion is left, `parseSuggestReply` gives null.

## Shape
The whole file, exactly:
```ts
import type { ExerciseData } from './types.ts'
import type { ExerciseInput } from './library.ts'
import { liveExercises, liveTypes } from './views.ts'
import { parseHowTo } from './howTo.ts'

export interface SuggestedExercise extends ExerciseInput {
  /** One sentence on why it suits what was asked for. */
  why: string
}

export const SUGGEST_NOTHING = 'Gemini did not suggest any new exercises. Try asking another way.'
export const SUGGEST_MAX = 5

export function suggestPrompt(text: string, data: ExerciseData): string {
  const types = liveTypes(data).map((t) => t.name + ' (counted in ' + t.measures.join(' and ') + ')')
  const exercises = liveExercises(data).map((e) => e.name)
  return [
    'Suggest exercises for an adult to do at home, with little or no equipment. Reply with only a JSON array, no other text.',
    'Give at most ' + SUGGEST_MAX + ' exercises, in this shape: [{"name": a short exercise name, "type": one of their exercise types below, "why": one sentence on why it suits what they asked for, "howTo": [3 to 5 short steps (how to start, how to move, how to finish), then one line starting "Tip: ", one starting "Avoid: ", one starting "Easier: " and one starting "Harder: "]}].',
    'Only suggest exercises that are safe for the person they describe. Where a doctor or physiotherapist should be asked first, say so in "why".',
    'Their exercise types: ' + types.join('; ') + '.',
    exercises.length > 0 ? 'They already have these exercises, so suggest different ones: ' + exercises.join(', ') + '.' : 'They have no exercises saved yet.',
    'What they asked for:',
    text.trim(),
  ].join('\n')
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function howToText(value: unknown): string {
  if (Array.isArray(value)) return parseHowTo(value.filter((line): line is string => typeof line === 'string').join('\n'))
  if (typeof value === 'string') return parseHowTo(value)
  return ''
}

/** The new exercises in the reply, or null when there are none. */
export function parseSuggestReply(reply: string, data: ExerciseData): SuggestedExercise[] | null {
  const start = reply.indexOf('[')
  const end = reply.lastIndexOf(']')
  if (start === -1 || end <= start) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(reply.slice(start, end + 1))
  } catch {
    return null
  }
  if (!Array.isArray(parsed)) return null
  const types = liveTypes(data)
  const taken = new Set(liveExercises(data).map((e) => e.name.toLowerCase()))
  const found: SuggestedExercise[] = []
  for (const entry of parsed as unknown[]) {
    if (found.length === SUGGEST_MAX) break
    if (!isObject(entry)) continue
    const name = typeof entry.name === 'string' ? entry.name.trim().slice(0, 100) : ''
    if (name === '' || taken.has(name.toLowerCase())) continue
    const typeName = typeof entry.type === 'string' ? entry.type.trim().toLowerCase() : ''
    const type = types.find((t) => t.name.toLowerCase() === typeName)
    if (type === undefined) continue
    const why = typeof entry.why === 'string' ? entry.why.trim().slice(0, 300) : ''
    taken.add(name.toLowerCase())
    found.push({ name, typeId: type.id, howTo: howToText(entry.howTo), why })
  }
  return found.length > 0 ? found : null
}
```

## Out of scope
Asking Gemini (the app does that with `askGemini`), the panel, and saving (the existing `addExercise` action).
