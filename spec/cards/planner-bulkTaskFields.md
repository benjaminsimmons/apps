# planner bulkTaskFields.ts

**File:** `src/planner/bulkTaskFields.ts`
**Tests:** `tests/planner-bulkTaskFields.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/customFields.ts`, `src/planner/tasks.ts`, `src/shared/dates.ts`, `src/shared/records.ts`, `src/planner/waiting.ts`

## Purpose
Every task field for Change in bulk ("Allow Gemini to get and suggest changes for all task fields"): how the fields in one of its changes are read and checked,
how they are put in words, and how they are set. How a task is shown to Gemini is in `bulkTaskPrompt.ts`.

## Interface
```ts
import type { CustomField, DateString, PlannerData, Priority, Repeat, Size, Task, Waiting } from './types.ts'
import type { CustomChanges } from './customFields.ts'

export interface BulkTaskFields {
  title?: string; due?: DateString | null; important?: boolean; done?: boolean; notes?: string; doneWhen?: string; waiting?: Waiting | null; priority?: Priority
  focus?: string | null; size?: Size | null; remind?: string | null; repeat?: Exclude<Repeat, 'custom'>
  tokenEstimate?: number | null; tokensActual?: number | null; custom?: CustomChanges
}
export function bulkFields(data: PlannerData): CustomField[]
export function readTaskFields(obj: Record<string, unknown>, data: PlannerData, task: Task): BulkTaskFields | null
export function describeTaskFields(f: BulkTaskFields, data: PlannerData): string[]
export function applyTaskFields(data: PlannerData, taskId: string, f: BulkTaskFields, newId: () => string, now: Date): PlannerData
```

## Rules
- **fields**: `bulkFields` is the live custom fields except attachments, which Planner sets itself and Gemini never reads or writes.
- **read**: `readTaskFields` reads each field by its type: a title not blank once trimmed; due null or a real date; important and done booleans (done only when it differs from the task's); notes and doneWhen trimmed text; waiting null, `plan` or `build`; priority `''`, `high`, `medium` or `low`; focus null or a live Focus plan's id; size null, `H`, `M` or `L`; remind null or text; repeat `none`, `daily`, `weekdays`, `weekly`, `monthly` or `yearly`; each token count null or a whole number of 0 or more; custom an object whose keys are `bulkFields` ids and values text, a number, true or false, or null.
- **read-invalid**: every field, and each custom value on its own, is kept only when `editTask` would accept it alone (tried in `try`/`catch` on the data, which is not changed), so one wrong value never takes the others with it. Null when nothing is left.
- **describe**: the parts in the order of `BulkTaskFields`, as the test holds them: such as `rename it "Oat milk"`, `no due date`, `star it`, `mark it done`, `notes "…"` (text over 60 characters cut to 59 and `…`), `clear its notes`, `priority high`, `put it in the Focus plan "March"`, `size M`, `remind at 2027-03-05 09:30`, `repeat it weekly`, `stop it repeating`, `token estimate 200000`, `tokens used 1200`, `"Shop" "Coles"`, `clear "Cost"`.
- **apply**: `applyTaskFields` sets every field but done with one `editTask` (focus is `focusId`, size `estimate`, waiting `waiting`), then, when done differs from the task's, calls `completeTask` with `newId()`, so a repeating task comes back as Planner always does it.
- **waiting** ("Planner: bulk set Waiting for you from search results"): `waiting` comes straight after `doneWhen` in `BulkTaskFields` and in every rule above. It is described as `"Waiting for you"` and its name from `WAITING` (in `waiting.ts`) in quotes, such as `"Waiting for you" "Plan to approve"`, or `clear "Waiting for you"` for null; any other value, such as `review`, is dropped.
- **one-job**: how a task is shown to Gemini (`taskForPrompt`) is in `bulkTaskPrompt.ts`, not here.

## Exact code
Written against the current file; the runner applies it and runs the checks.

```
<<<<<<< SEARCH
import type { DateString, PlannerData, Priority, Repeat, Size, Task } from './types.ts'
=======
import type { DateString, PlannerData, Priority, Repeat, Size, Task, Waiting } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { live } from '../shared/records.ts'
=======
import { live } from '../shared/records.ts'
import { WAITING } from './waiting.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  doneWhen?: string
  priority?: Priority
=======
  doneWhen?: string
  /** What waits for the person: a plan to approve or a build to check; null clears it. */
  waiting?: Waiting | null
  priority?: Priority
>>>>>>> REPLACE
<<<<<<< SEARCH
const SIZES = ['H', 'M', 'L']
=======
const SIZES = ['H', 'M', 'L']
const WAITS = ['plan', 'build']
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (f.doneWhen !== undefined) c.doneWhen = f.doneWhen
=======
  if (f.doneWhen !== undefined) c.doneWhen = f.doneWhen
  if (f.waiting !== undefined) c.waiting = f.waiting
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (typeof obj.doneWhen === 'string') found.doneWhen = obj.doneWhen.trim()
=======
  if (typeof obj.doneWhen === 'string') found.doneWhen = obj.doneWhen.trim()
  if (obj.waiting === null || (typeof obj.waiting === 'string' && WAITS.includes(obj.waiting))) found.waiting = obj.waiting as Waiting | null
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (f.doneWhen !== undefined) parts.push(f.doneWhen === '' ? 'clear "Done when"' : '"Done when" ' + quoted(f.doneWhen))
=======
  if (f.doneWhen !== undefined) parts.push(f.doneWhen === '' ? 'clear "Done when"' : '"Done when" ' + quoted(f.doneWhen))
  if (f.waiting !== undefined) parts.push(f.waiting === null ? 'clear "Waiting for you"' : '"Waiting for you" ' + quoted(WAITING.find(([w]) => w === f.waiting)?.[1] ?? f.waiting))
>>>>>>> REPLACE
<<<<<<< SEARCH
  return d
}

/** A task as Gemini reads it: every field it has, leaving out empty ones and attachment folders. */
export function taskForPrompt(t: Task, data: PlannerData): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: t.id, list: t.listId, title: t.title, done: t.done, due: t.due, starred: t.important,
    completed: t.completedAt === null ? null : t.completedAt.slice(0, 10),
  }
  if (t.notes !== '') out.notes = t.notes
  if (t.steps.length > 0) out.steps = t.steps.map((s) => ({ title: s.title, done: s.done }))
  if (t.doneWhen) out.doneWhen = t.doneWhen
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
=======
  return d
}
>>>>>>> REPLACE
```
