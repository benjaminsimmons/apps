# planner tasks.ts

**File:** `src/planner/tasks.ts`
**Tests:** `tests/planner-tasks.test.ts`, `tests/planner-tasks-releaseNote.test.ts`
**Depends on:** `src/planner/views.ts`, `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/dates.ts`, `src/planner/estimates.ts`, `src/planner/customFields.ts`

## Purpose
Every change a user can make to a task, as pure functions that return new data. Deleting marks the task
`deleted: true` rather than removing it, so the deletion reaches the user's other devices.

## Interface
```ts
import type { DateString, PlannerData, Priority, Repeat, RepeatRule, Size } from './types.ts'

export const MAX_TITLE = 200
export const MAX_NOTES = 5000
export const MAX_DONE_WHEN = 500
export const MAX_SPEC_CARDS = 2000
export const MAX_BRANCH = 200
export const MAX_RELEASE_NOTE = 500

export interface TaskChanges {
  title?: string
  listId?: string
  due?: DateString | null
  remind?: string | null
  repeat?: Repeat
  /** Goes with `repeat: 'custom'`. */
  repeatRule?: RepeatRule
  notes?: string
  important?: boolean
  priority?: Priority
  focusId?: string | null
  myDay?: DateString | null
  doneWhen?: string
  /** One sentence for the sprint review; blank removes it. */
  releaseNote?: string
  /** null removes the size. */
  estimate?: Size | null
  /** A number, or text such as `200k` read with `parseTokens`; null or blank text removes it. */
  tokenEstimate?: number | string | null
  tokensActual?: number | string | null
}

export function checkTitle(title: string): string
export function addTask(data: PlannerData, listId: string, title: string, id: string, now: Date, extra?: TaskChanges): PlannerData
export function editTask(data: PlannerData, taskId: string, changes: TaskChanges, now: Date): PlannerData
export function completeTask(data: PlannerData, taskId: string, newId: string, now: Date): PlannerData
export function deleteTask(data: PlannerData, taskId: string, now: Date): PlannerData
export function moveTask(data: PlannerData, taskId: string, direction: 'up' | 'down', now: Date): PlannerData
```

## Rules
- **check-title**: `checkTitle` returns the trimmed title. Blank throws `PlannerError('Write what the task is.')` (from `lists.ts`); longer than `MAX_TITLE` throws `PlannerError('Tasks can be at most 200 characters.')`.
- **add-task**: `addTask` appends a task to `data.tasks` with: `id`, `listId`, the checked title, `done: false`, `important: false`, `myDay: null`, `due: null`, `remind: null`, `repeat: 'none'`, `notes: ''`, `steps: []`, `priority: ''`, `focusId: null`, `createdAt` and `updatedAt` both `now.toISOString()`, `completedAt: null`; then the fields in `extra`, checked as `editTask` checks them.
- **add-needs-list**: adding to, or moving a task to, a list id that is missing or deleted throws `PlannerError('That list no longer exists.')`.
- **edit-task**: `editTask` changes only the fields present in `changes` and sets `updatedAt` to `now.toISOString()`. `{ due: null }` removes the due date; leaving `due` out keeps it. A task id that is missing or deleted returns the same data object (`===`).
- **edit-checks**: a title is checked with `checkTitle`. A due date or My Day date that is not null must pass `isValidDate`, or throws `PlannerError('Choose a real date for the due date.')`. A reminder that is not null must be exactly `YYYY-MM-DDTHH:MM` with a real date (`isValidDate` on the first 10 characters), hours 00 to 23 and minutes 00 to 59, or throws `PlannerError('Choose a real date and time for the reminder.')`. Notes longer than `MAX_NOTES` throw `PlannerError('Notes can be at most 5,000 characters.')`. Checks run in the order of the fields in `TaskChanges`.
- **complete**: `completeTask` on a task that is not done sets `done: true` and `completedAt: now.toISOString()`. On a done task it sets `done: false` and `completedAt: null`. Either way `updatedAt` becomes `now.toISOString()`. A missing or deleted id returns the same data object.
- **complete-repeat**: completing (not un-completing) a task whose `repeat` is not `'none'` also appends a new task: a copy of it with `id: newId`, `done: false`, `completedAt: null`, `myDay: null`, every step with `done: false`, `createdAt` and `updatedAt` `now.toISOString()`, and `due` set to `nextDate(task.due ?? todayString(now), task.repeat)`. Today is always `todayString(now)` (the local date, from `./dates.ts`), never `now.toISOString()`, which gives the UTC date and is a day behind in the early morning east of London. When the task had a reminder, the new reminder is `nextDate` of the reminder's date (its first 10 characters, same repeat) followed by the same time. `newId` is not used otherwise.
- **custom-repeat** ("Add a custom repeat schedule eg  every x days. Or every mon wed fri"): in `checkChanges`, when `changes.repeat` is `'custom'` or `changes.repeatRule` is not undefined, `isRepeatRule(changes.repeatRule)` (from `./dates.ts`) must be true, or it throws `PlannerError('Choose how often the task repeats: a number from 1 to 99.')`. `withChanges` deletes `repeatRule` when the result's `repeat` is not `'custom'`. Every `nextDate` call in `completeTask` passes `task.repeatRule` as its third value, so the copy comes back on the custom date and keeps the rule.
- **unflag-clears-rank**: a task that is not important keeps no `importantRank`: `withChanges` deletes it whenever the result's `important` is false, so unstarring a task, or any edit to an unstarred one, drops its old place in the Important order ("Remove importance order when unflagging it as important"). A starred task keeps its `importantRank`.
- **delete-task**: sets `deleted: true` and `updatedAt`.
- **never-mutates**: no function changes its input.

- **done-when**: a `doneWhen` change is trimmed; longer than `MAX_DONE_WHEN` throws `PlannerError('Keep "Done when" under 500 characters.')`. In `editTask`, a blank `doneWhen` removes the key from the task (never `doneWhen: ''`); otherwise the task gets the trimmed text (#329 (Planner: a Done when field on tasks, and keep fields it does not know)). Write it as: `const next: Task = { ...task, ...checked, updatedAt }` then `if (next.doneWhen === '') delete next.doneWhen`.
- **estimates**: an `estimate` that is not null must be `'H'`, `'M'` or `'L'`, or throws `PlannerError('Choose a size of H, M or L.')` (#334 (Planner: show and edit the task size estimate (H, M, L))). A `tokenEstimate` or `tokensActual` that is text is read with `parseTokens` from `estimates.ts` (blank text becomes null); a number must be a whole number of 0 or more, or throws `PlannerError('Write tokens as a number, such as 200k or 1.5M.')` (#335 (Planner: token estimate and tokens actually used on tasks)). In `editTask` (and `addTask`'s extra), when any of the three ends up null the key is removed from the task, the same way as a blank `doneWhen`: `for (const k of ['estimate', 'tokenEstimate', 'tokensActual'] as const) if (next[k] === null) delete next[k]` after building `next`. These checks run after the `doneWhen` check.
- **move**: `moveTask` moves an open task one place up or down among the open tasks of its list (#327 (Planner: reorder tasks by hand and keep the order)).
  The order is `splitDone(listTasks(data, task.listId)).open`. A missing, deleted or done task, or a move past either end, returns the same data object.
  Otherwise the task swaps places with its neighbour, and then every open task of that list gets `rank` equal to its new place (1 first);
  only a task whose `rank` changes gets `updatedAt: now.toISOString()`. No other task changes, and `data.tasks` keeps its order.
- **custom**: `TaskChanges.custom` is checked with `checkCustom` against what the task holds, and merged with `mergeCustom`, so only the fields named change. A task with no values left has no `custom`.
- **code-fields** ("Planner: link a task's spec cards and branch"): `specCards` is saved one name per line: each line trimmed, blank lines left out, longer than `MAX_SPEC_CARDS` (2000) throws `PlannerError('Keep "Spec cards" under 2,000 characters.')`; `branch` is trimmed, longer than `MAX_BRANCH` (200) throws `PlannerError('Keep "Branch" under 200 characters.')`. Either one blank is removed from the task (no key).
- **release-note** ("Planner: a sprint review page for a Focus plan"): `TaskChanges` has `releaseNote?: string`. It is trimmed; longer than `MAX_RELEASE_NOTE` (500) throws `PlannerError('Keep "Release note" under 500 characters.')`. This check runs straight after the `branch` check. A blank release note is removed from the task (no key), the same way as a blank `branch`; leaving `releaseNote` out of the changes keeps the task's note.
- **waiting** ("Show what Claude is waiting for me to review and approve"): `TaskChanges` has `waiting?: Waiting | null`. A value other than `plan`, `build` or null is refused with a `PlannerError` starting "Choose what is waiting"; null leaves the field out.
- **task-layout** ("Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."): `TaskChanges` has `layoutId?: string | null`; null leaves the field out. A layout id that is not in `data.settings.layouts` is refused with `PlannerError('That task layout no longer exists.')`, unless it is the one the task already has.

## Shape
Keep the file under about 120 lines: one checking function shared by adding and editing, and each export short.
Define every function once; `checkTitle` is the exported one, with no private copy.
```ts
const REMIND = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/

function checkChanges(data: PlannerData, changes: TaskChanges): TaskChanges {
  const out: TaskChanges = { ...changes }
  if (changes.title !== undefined) out.title = checkTitle(changes.title)
  if (changes.listId !== undefined && !data.lists.some((l) => l.id === changes.listId && !l.deleted))
    throw new PlannerError('That list no longer exists.')
  if (changes.due !== undefined && changes.due !== null && !isValidDate(changes.due))
    throw new PlannerError('Choose a real date for the due date.')
  if ((changes.repeat === 'custom' || changes.repeatRule !== undefined) && !isRepeatRule(changes.repeatRule))
    throw new PlannerError('Choose how often the task repeats: a number from 1 to 99.')
  // ... the reminder check with REMIND, the notes length, then myDay like due
  return out
}

function findLive(data: PlannerData, taskId: string): Task | null {
  return data.tasks.find((t) => t.id === taskId && !t.deleted) ?? null
}

function replaceTask(data: PlannerData, task: Task): PlannerData {
  return { ...data, tasks: data.tasks.map((t) => (t.id === task.id ? task : t)) }
}
```
`moveTask` is written exactly like this:
```ts
export function moveTask(data: PlannerData, taskId: string, direction: 'up' | 'down', now: Date): PlannerData {
  const task = findLive(data, taskId)
  if (task === null || task.done) return data
  const order = splitDone(listTasks(data, task.listId)).open.map((t) => t.id)
  const at = order.indexOf(taskId)
  const to = direction === 'up' ? at - 1 : at + 1
  if (at < 0 || to < 0 || to >= order.length) return data
  ;[order[at], order[to]] = [order[to], order[at]]
  const stamp = now.toISOString()
  return { ...data, tasks: data.tasks.map((t) => {
    const place = order.indexOf(t.id) + 1
    return place === 0 || t.rank === place ? t : { ...t, rank: place, updatedAt: stamp }
  }) }
}
```
Every other function stays exactly as it was before `moveTask` was added.
`completeTask` is written exactly like this:
```ts
export function completeTask(data: PlannerData, taskId: string, newId: string, now: Date): PlannerData {
  const task = findLive(data, taskId)
  if (!task) return data
  
  const today = todayString(now)
  const isCompleting = !task.done
  const updated = {
    ...task,
    done: isCompleting,
    completedAt: isCompleting ? now.toISOString() : null,
    updatedAt: now.toISOString(),
  }
  
  let result = replaceTask(data, updated)
  
  if (isCompleting && task.repeat !== 'none') {
    const due = task.due ? nextDate(task.due, task.repeat, task.repeatRule) : nextDate(today, task.repeat, task.repeatRule)
    const remind = task.remind ? 
      `${nextDate(task.remind.substring(0, 10), task.repeat, task.repeatRule)}T${task.remind.substring(11, 16)}` : null
    
    const newTask: Task = {
      ...task,
      id: newId,
      done: false,
      completedAt: null,
      myDay: null,
      steps: task.steps.map(s => ({ ...s, done: false })),
      due,
      remind,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    }
    
    result = { ...result, tasks: [...result.tasks, newTask] }
  }
  
  return result
}
```
`checkChanges` turns token text into a number (or null) with `parseTokens`, so after it the token fields are numbers or null.
Both `addTask` and `editTask` build the new task with this one helper, written exactly like this:
```ts
type Loose = Omit<Task, 'estimate' | 'tokenEstimate' | 'tokensActual'> &
  { estimate?: Size | null; tokenEstimate?: number | string | null; tokensActual?: number | string | null }

function withChanges(task: Task, checked: TaskChanges, updatedAt: string): Task {
  const next: Loose = { ...task, ...checked, updatedAt }
  if (next.doneWhen === '') delete next.doneWhen
  if (next.important === false) delete next.importantRank
  if (next.repeat !== 'custom') delete next.repeatRule
  for (const k of ['estimate', 'tokenEstimate', 'tokensActual'] as const) if (next[k] === null) delete next[k]
  return next as Task
}
```
`addTask` checks `listId` with `checkChanges(data, { listId })` first, builds the new task, then applies
`checkChanges(data, extra ?? {})` over it. `editTask` is `findLive`, `checkChanges`, then `replaceTask` with
`withChanges(task, checked, updatedAt)`. `completeTask` uses `findLive` and `replaceTask`, then appends the copy for a repeat.

## Out of scope
Steps (another file), lists, sorting.

## Exact code
Not yet run in a scratch copy: each SEARCH was checked to match the current file exactly once. The runner applies it and runs the checks; if they fail, the old file is put back.

```
<<<<<<< SEARCH
export const MAX_BRANCH = 200
=======
export const MAX_BRANCH = 200
export const MAX_RELEASE_NOTE = 500
>>>>>>> REPLACE
<<<<<<< SEARCH
  /** A git branch; blank removes it. */
  branch?: string
=======
  /** A git branch; blank removes it. */
  branch?: string
  /** One sentence for the sprint review of the task's Focus plan; blank removes it ("Planner: a sprint review page for a Focus plan"). */
  releaseNote?: string
>>>>>>> REPLACE
<<<<<<< SEARCH
    out.branch = trimmed
  }
=======
    out.branch = trimmed
  }
  if (changes.releaseNote !== undefined) {
    const trimmed = changes.releaseNote.trim()
    if (trimmed.length > MAX_RELEASE_NOTE) throw new PlannerError('Keep "Release note" under 500 characters.')
    out.releaseNote = trimmed
  }
>>>>>>> REPLACE
<<<<<<< SEARCH
  if (next.branch === '') delete next.branch
=======
  if (next.branch === '') delete next.branch
  if (next.releaseNote === '') delete next.releaseNote
>>>>>>> REPLACE
```
