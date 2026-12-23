# planner bulkTaskPrompt.ts

**File:** `src/planner/bulkTaskPrompt.ts`
**Tests:** `tests/planner-bulkTaskPrompt.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/bulkTaskFields.ts`

## Purpose
How one task is shown to Gemini for Change in bulk: every field it has, leaving out empty ones and attachment folders.
Moved out of `bulkTaskFields.ts`, which had passed 150 lines, when the task gained "Waiting for you" there ("Planner: bulk set Waiting for you from search results").

## Interface
```ts
import type { PlannerData, Task } from './types.ts'

/** A task as Gemini reads it: every field it has, leaving out empty ones and attachment folders. */
export function taskForPrompt(t: Task, data: PlannerData): Record<string, unknown>
```

## Rules
- **prompt**: `taskForPrompt` gives `{ id, list, title, done, due, starred, completed }` (`list` the task's `listId`, `starred` its `important`, `completed` the first 10 characters of `completedAt`, or null), then only the fields the task has, in this order: `notes` (when not `''`), `steps` as `{ title, done }` (when it has any), `doneWhen` (when not blank), `waiting`, `priority` (when not `''`), `focus` (its `focusId`, when set), `size` (its `estimate`, when set), `remind` (when set), `repeat` (when not `none`), `tokenEstimate` and `tokensActual` (each when not undefined), and `custom`.
- **waiting** ("Planner: bulk set Waiting for you from search results"): `waiting` is the task's `waiting`, `plan` or `build`, and is left out when the task has none.
- **custom**: `custom` holds only the task's values whose ids are among `bulkFields(data)` (from `bulkTaskFields.ts`), so an attachment folder is never sent; it is left out when no value is left.
- **never-mutates**: the task and the data are not changed.

## Out of scope
The rest of the request (`bulkPrompt.ts`), and reading Gemini's answer.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { PlannerData, Task } from './types.ts'
import { bulkFields } from './bulkTaskFields.ts'

/** A task as Gemini reads it: every field it has, leaving out empty ones and attachment folders. */
export function taskForPrompt(t: Task, data: PlannerData): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: t.id, list: t.listId, title: t.title, done: t.done, due: t.due, starred: t.important,
    completed: t.completedAt === null ? null : t.completedAt.slice(0, 10),
  }
  if (t.notes !== '') out.notes = t.notes
  if (t.steps.length > 0) out.steps = t.steps.map((s) => ({ title: s.title, done: s.done }))
  if (t.doneWhen) out.doneWhen = t.doneWhen
  if (t.waiting) out.waiting = t.waiting
  if (t.priority !== '') out.priority = t.priority
  if (t.focusId) out.focus = t.focusId
  if (t.estimate) out.size = t.estimate
  if (t.remind) out.remind = t.remind
  if (t.repeat !== 'none') out.repeat = t.repeat
  if (t.tokenEstimate !== undefined) out.tokenEstimate = t.tokenEstimate
  if (t.tokensActual !== undefined) out.tokensActual = t.tokensActual
  const allowed = new Set(bulkFields(data).map((f) => f.id))
  const custom = Object.fromEntries(Object.entries(t.custom ?? {}).filter(([id]) => allowed.has(id)))
  if (Object.keys(custom).length > 0) out.custom = custom
  return out
}
```
