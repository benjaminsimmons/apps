# planner suggest.ts

**File:** `src/planner/suggest.ts`
**Tests:** `tests/planner-suggest.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`

## Purpose
The optional "Suggest steps" helper: writes the question sent to Gemini (with the user's own key) and turns its answer into step titles.
Steps can always be added by hand; this only saves typing.

## Interface
```ts
import type { PlannerData, Task } from './types.ts'

export function stepsPrompt(task: Task, data: PlannerData, wholeList: boolean): string
export function parseSteps(answer: string): string[]
```

## Rules
- **prompt**: `stepsPrompt(task, data, wholeList)` gives Gemini everything about the task, so it adds to the steps rather than repeating them (#347 (Planner: Gemini step suggestions use the whole task, and optionally the whole list)). It is these lines joined with `\n`, leaving out each line marked "only when" whose condition does not hold:
  1. `Break this task into 3 to 7 short, practical steps.` when the task has no steps, otherwise `Suggest up to 5 more short, practical steps for this task. Do not repeat the steps it already has.`
  2. `Reply with one step per line and nothing else.`
  3. `Task: ` + the title.
  4. `List: ` + the name of the task's list in `data.lists` (only when that list is found).
  5. `Notes: ` + the notes (only when not empty).
  6. `Done when: ` + `task.doneWhen` (only when set).
  7. `Due: ` + `task.due` (only when not null).
  8. `Priority: ` + `task.priority` (only when not `''`).
  9. `Focus plan: ` + the plan's name, plus `' (goal: ' + goal + ')'` when its goal is not empty (only when `task.focusId` is the id of a plan in `data.plans`).
  10. `Size: ` + `task.estimate` (only when set).
  11. `Steps it already has:` followed by one line per step, `'- ' + step.title`, plus `' (done)'` when the step is done (only when the task has steps).
  12. Only when `wholeList` is true and the list has other tasks to do: `Other tasks in this list:`, then for each task in `listTasks(data, task.listId)` (from `views.ts`) that is not done and is not this task, a line `'- ' + its title`, followed by one line per step of it, `'  - ' + step.title`.
  Example, a task with no steps or other fields: `'Break this task into 3 to 7 short, practical steps.\nReply with one step per line and nothing else.\nTask: Move house\nList: Tasks'`.
- **parse-lines**: `parseSteps` gives one step per non-blank line, trimmed, with a leading bullet (`-`, `*`, `•`) or number (`1.`, `2)`) and the spaces after it removed. Example: `'1. Pack bags\n- Book taxi\n\n'` gives `['Pack bags', 'Book taxi']`.
- **parse-limits**: at most 10 steps (the first 10); each step cut to 200 characters; lines that are empty after removing the bullet are skipped.

## Shape
For each line: `const step = line.trim().replace(/^(?:[-*•]|\d+[.)])\s*/, '').trim()`; skip it when `step` is `''`;
otherwise push `step.slice(0, 200)`, and stop once there are 10. Trim before removing the bullet, and trim again after.

## Out of scope
Calling Gemini (the app does that with `askGemini`).
