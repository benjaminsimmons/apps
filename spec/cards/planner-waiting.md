# planner waiting.ts

**File:** `src/planner/waiting.ts`
**Tests:** `tests/planner-waiting.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/tasks.ts`, `src/planner/lists.ts`, `src/planner/views.ts`, `src/shared/dates.ts`

## Purpose
What Claude is waiting for Ben to review ("Show what Claude is waiting for me to review and approve"): the names of what a task can wait for, the tasks waiting, and the two answers, Approve and Ask for changes, as pure functions.

## Rules
- **names**: `WAITING` is `[['plan', 'Plan to approve'], ['build', 'Build to check']]`; `waitingText(task)` is the name of what it waits for, or `''`.
- **groups**: `waitingTasks(data)` gives `{ plan, build }`: the live open tasks waiting for each, in `activeTasks` order; done tasks are left out.
- **approve**: `approve(data, id, now)` is `editTask` with `{ waiting: null }`, so the notes stay as they are.
- **ask-for-changes**: `askForChanges(data, id, what, now)` clears `waiting` and adds a line to the notes, after a line break when there are notes: `<today>: Changes asked for: <what>`, or `<today>: Changes asked for.` when `what` is blank. `what` is trimmed and its line breaks become spaces; today is `todayString(now)`. Notes that would pass 5,000 characters are refused with a `PlannerError` that says to shorten them in Task details; a missing task returns the same data.

## Out of scope
Who answered, and a history of answers beyond the note line.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { PlannerData, Task, Waiting } from './types.ts'
import { editTask, MAX_NOTES } from './tasks.ts'
import { PlannerError } from './lists.ts'
import { activeTasks } from './views.ts'
import { todayString } from '../shared/dates.ts'

/** What a task can wait for Ben to do, with its name, in the order the Waiting page shows them. */
export const WAITING: [Waiting, string][] = [['plan', 'Plan to approve'], ['build', 'Build to check']]

/** The name of what the task waits for, or '' when nothing is. */
export function waitingText(task: Task): string {
  return WAITING.find(([w]) => w === task.waiting)?.[1] ?? ''
}

/** The open tasks waiting for Ben, split into plans to approve and builds to check, each in Planner's usual order. */
export function waitingTasks(data: PlannerData): Record<Waiting, Task[]> {
  const open = activeTasks(data).filter((t) => !t.done)
  return { plan: open.filter((t) => t.waiting === 'plan'), build: open.filter((t) => t.waiting === 'build') }
}

/** Approves what the task waits for: nothing is waiting any more. */
export function approve(data: PlannerData, taskId: string, now: Date): PlannerData {
  return editTask(data, taskId, { waiting: null }, now)
}

/** Sends the task back: nothing is waiting any more, and its notes gain a line dated today, "Changes asked for", with what to change when given. */
export function askForChanges(data: PlannerData, taskId: string, what: string, now: Date): PlannerData {
  const task = activeTasks(data).find((t) => t.id === taskId)
  if (task === undefined) return data
  const text = what.trim().replace(/\s*\n\s*/g, ' ')
  const line = todayString(now) + ': Changes asked for' + (text === '' ? '.' : ': ' + text)
  const notes = task.notes.trimEnd() === '' ? line : task.notes.trimEnd() + '\n' + line
  if (notes.length > MAX_NOTES) throw new PlannerError('The notes would be over 5,000 characters: shorten them in Task details first.')
  return editTask(data, taskId, { waiting: null, notes }, now)
}
```
