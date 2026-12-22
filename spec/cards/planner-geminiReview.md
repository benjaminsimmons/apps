# planner geminiReview.ts

**File:** `src/planner/geminiReview.ts`
**Tests:** `tests/planner-geminiReview.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/rounds.ts`, `src/planner/stage.ts`

## Purpose
Gemini's review of a task's branch diff ("Planner: Gemini reviews a task's branch diff"): the prompt, the findings it gives back, and where they are saved on the task.

## Interface
```ts
import type { PlannerData, Task } from './types.ts'
export const REVIEW_HEADING: string
export const NO_FINDINGS: string
export function reviewPrompt(task: Task, diff: string): string
export function readFindings(answer: string): string
export function saveReview(data: PlannerData, taskId: string, branch: string, findings: string, now: Date): PlannerData
export function asBuildReview(task: Task): boolean
```

## Rules
- **prompt**: asks for what is wrong or missing, most serious first, one finding per line starting `- ` and naming the file, leaving out style; then `Task: <title>`, `Done when: …` and `Notes:` only when not blank, then the diff; never two blank lines together.
- **work-order**: `asBuildReview(task)` is true when `stage(task)` (from `./stage.ts`) is `review` or `waiting for Ben`; then the findings (CRLF made LF, trimmed) become the next `build review` round by `gemini`, through `addRound`.
- **other-stages**: at any other stage, or with no work order, they go in the notes as below, so the task never moves back to waiting for Ben or skips its review.
- **notes**: otherwise they go at the end of the notes, a blank line after any notes, under `## Gemini's review of <branch>, <YYYY-MM-DD>`, and `updatedAt` becomes now.
- **blank-or-missing**: a blank answer throws `NO_FINDINGS` (`Gemini sent no findings. Try again.`); a missing or deleted task leaves the data as it was.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Gemini's review of a task's branch diff: the prompt, the findings it gives back, and where they are saved on the task
 * ("Planner: Gemini reviews a task's branch diff"). */
import type { PlannerData, Task } from './types.ts'
import { PlannerError } from './lists.ts'
import { addRound } from './rounds.ts'
import { stage } from './stage.ts'

export const REVIEW_HEADING = '## Gemini\'s review'
export const NO_FINDINGS = 'Gemini sent no findings. Try again.'

/** What Gemini is asked: the task, what it should do, and the branch's diff. */
export function reviewPrompt(task: Task, diff: string): string {
  return [
    'You are reviewing a code change for the task below. List what is wrong or missing, most serious first, one finding per line,',
    'each starting with "- " and naming the file. Say what would break and how to fix it. Leave out style. If nothing is wrong, write "- Nothing found."',
    '', 'Task: ' + task.title,
    task.doneWhen !== undefined && task.doneWhen.trim() !== '' ? 'Done when: ' + task.doneWhen.trim() : '',
    task.notes.trim() === '' ? '' : 'Notes:\n' + task.notes.trim(),
    '', diff,
  ].filter((line, i, all) => line !== '' || all[i - 1] !== '').join('\n')
}

/** Gemini's answer as findings, trimmed; a blank answer throws `NO_FINDINGS`. */
export function readFindings(answer: string): string {
  const text = answer.replace(/\r\n/g, '\n').trim()
  if (text === '') throw new PlannerError(NO_FINDINGS)
  return text
}

/** True when Gemini's findings may be the task's build review: its work order waits for a review, or for Ben's answer on one.
 * At any other stage a new round would move the task back, or skip a step, so the findings go in the notes instead. */
export function asBuildReview(task: Task): boolean {
  const now = stage(task)
  return now === 'review' || now === 'waiting for Ben'
}

/** The data with Gemini's findings on the task: the next round of the build review, by Gemini, when `asBuildReview`,
 * otherwise at the end of its notes under `REVIEW_HEADING` with the branch named. A missing or deleted task leaves the data as it was. */
export function saveReview(data: PlannerData, taskId: string, branch: string, findings: string, now: Date): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && t.deleted !== true)
  if (task === undefined) return data
  const body = readFindings(findings)
  if (asBuildReview(task)) return addRound(data, taskId, 'build review', body, 'gemini', now)
  const section = REVIEW_HEADING + ' of ' + branch.trim() + ', ' + now.toISOString().slice(0, 10) + '\n\n' + body
  const notes = task.notes.trim() === '' ? section : task.notes.trimEnd() + '\n\n' + section
  return { ...data, tasks: data.tasks.map((t) => (t.id === taskId ? { ...t, notes, updatedAt: now.toISOString() } : t)) }
}
```
