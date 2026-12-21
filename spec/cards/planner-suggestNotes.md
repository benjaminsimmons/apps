# planner suggestNotes.ts

**File:** `src/planner/suggestNotes.ts`
**Tests:** `tests/planner-suggestNotes.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/suggest.ts`

## Purpose
The optional "Write notes and steps with Gemini" helper ("Gemini should be able to write notes", "Allow Gemini to convert a task name into notes and steps"):
writes the question sent to Gemini with the user's own key, and reads its answer into notes and step titles that the person sees before anything is added.

## Interface
```ts
import type { PlannerData, Task } from './types.ts'

export const NOTES_UNREAD = "Gemini's answer could not be read. Try again."
export interface NotesSuggestion { notes: string; steps: string[] }
export function notesPrompt(task: Task, data: PlannerData): string
export function parseNotes(answer: string): NotesSuggestion | null
```

## Rules
- **prompt**: `notesPrompt` is these lines joined with `\n`: `Write notes and steps for this task, starting from its name.`, `Reply with JSON only, in this form: {"notes": "...", "steps": ["...", "..."]}`, `notes: 2 to 5 short sentences on what the task involves and what to check or have ready, in plain text. Do not repeat what its notes already say.`, then `steps: 3 to 7 short, practical steps, in order.` when the task has no steps, else `steps: up to 5 more short, practical steps, in order. Do not repeat the steps it already has.`
- **prompt-whole-task**: then the task's details, exactly the lines `stepsPrompt(task, data, false)` gives after its first two, so both helpers tell Gemini the same about a task (name, list, notes, Done when, due, priority, Focus plan and goal, size, steps).
- **parse**: `parseNotes` reads the text from the first `{` to the last `}` as JSON; fences and words around it are ignored. `notes` is the `notes` string trimmed, `''` when it is missing or not a string. `steps` are the string items of `steps` (others dropped, line breaks inside one made spaces) cleaned by `parseSteps`, so numbering is taken off.
- **parse-limits**: notes are cut to 2000 characters; steps keep `parseSteps`' limits (10 steps, 200 characters each).
- **parse-unreadable**: it gives `null` when there is no object, the JSON cannot be read, it is not an object, or both notes and steps are empty.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { PlannerData, Task } from './types.ts'
import { parseSteps, stepsPrompt } from './suggest.ts'

/** Shown when Gemini's answer has no notes or steps that can be read. */
export const NOTES_UNREAD = "Gemini's answer could not be read. Try again."

/** Notes and steps Gemini suggests for one task, before the person accepts them. */
export interface NotesSuggestion {
  notes: string
  steps: string[]
}

/** The question for "Write notes and steps with Gemini": the task's details are the same lines "Suggest steps" sends. */
export function notesPrompt(task: Task, data: PlannerData): string {
  const details = stepsPrompt(task, data, false).split('\n').slice(2)
  return [
    'Write notes and steps for this task, starting from its name.',
    'Reply with JSON only, in this form: {"notes": "...", "steps": ["...", "..."]}',
    'notes: 2 to 5 short sentences on what the task involves and what to check or have ready, in plain text. Do not repeat what its notes already say.',
    task.steps.length === 0
      ? 'steps: 3 to 7 short, practical steps, in order.'
      : 'steps: up to 5 more short, practical steps, in order. Do not repeat the steps it already has.',
    ...details,
  ].join('\n')
}

/** Reads Gemini's answer: the JSON object in it, notes cut to 2000 characters, steps cleaned as parseSteps does. Null when there is nothing to use. */
export function parseNotes(answer: string): NotesSuggestion | null {
  const start = answer.indexOf('{')
  const end = answer.lastIndexOf('}')
  if (start < 0 || end < start) return null
  let body: unknown
  try {
    body = JSON.parse(answer.slice(start, end + 1))
  } catch {
    return null
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null
  const notes = 'notes' in body && typeof body.notes === 'string' ? body.notes.trim().slice(0, 2000) : ''
  const titles = 'steps' in body && Array.isArray(body.steps) ? (body.steps as unknown[]).filter((s): s is string => typeof s === 'string') : []
  const steps = parseSteps(titles.map((s) => s.replace(/\n/g, ' ')).join('\n'))
  if (notes === '' && steps.length === 0) return null
  return { notes, steps }
}
```
