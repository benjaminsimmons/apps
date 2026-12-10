# planner suggest.ts

**File:** `src/planner/suggest.ts`
**Tests:** `tests/planner-suggest.test.ts`
**Depends on:** `src/planner/types.ts`

## Purpose
The optional "Suggest steps" helper: writes the question sent to Gemini (with the user's own key) and turns its answer into step titles.
Steps can always be added by hand; this only saves typing.

## Interface
```ts
import type { Task } from './types.ts'

export function stepsPrompt(task: Task): string
export function parseSteps(answer: string): string[]
```

## Rules
- **prompt**: `stepsPrompt(task)` is these lines joined with `\n`: `Break this task into 3 to 7 short, practical steps.`, `Reply with one step per line and nothing else.`, `Task: ` + the title, and, only when the notes are not empty, `Notes: ` + the notes.
- **parse-lines**: `parseSteps` gives one step per non-blank line, trimmed, with a leading bullet (`-`, `*`, `•`) or number (`1.`, `2)`) and the spaces after it removed. Example: `'1. Pack bags\n- Book taxi\n\n'` gives `['Pack bags', 'Book taxi']`.
- **parse-limits**: at most 10 steps (the first 10); each step cut to 200 characters; lines that are empty after removing the bullet are skipped.

## Shape
For each line: `const step = line.trim().replace(/^(?:[-*•]|\d+[.)])\s*/, '').trim()`; skip it when `step` is `''`;
otherwise push `step.slice(0, 200)`, and stop once there are 10. Trim before removing the bullet, and trim again after.

## Out of scope
Calling Gemini (the app does that with `askGemini`).
