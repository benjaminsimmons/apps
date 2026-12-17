# planner bulk.ts

**File:** `src/planner/bulk.ts`
**Tests:** `tests/planner-bulk.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/tasks.ts`, `src/planner/steps.ts`, `src/planner/views.ts`, `src/shared/dates.ts`, `src/shared/records.ts`

## Purpose
Bulk changes asked of Gemini in plain words (Planner: bulk changes by asking Gemini, approved before they run):
the request Planner sends, reading Gemini's answer as a list of changes Planner already knows how to make,
each change in plain words for the person to tick, making the ticked ones as one change, and undoing it again.
Gemini can only suggest; nothing changes until the person approves. Pure functions.

## Interface
```ts
import type { DateString, PlannerData } from './types.ts'

export type BulkAction =
  | { kind: 'addTask'; list: string; title: string; due?: DateString }
  | { kind: 'editTask'; task: string; title?: string; due?: DateString | null; important?: boolean }
  | { kind: 'moveTask'; task: string; list: string }
  | { kind: 'deleteTask'; task: string }
  | { kind: 'addList'; name: string }
  | { kind: 'renameList'; list: string; name: string }
  | { kind: 'deleteList'; list: string }
  | { kind: 'mergeLists'; from: string; into: string }
  | { kind: 'mergeTasks'; tasks: string[]; into: string }
  | { kind: 'orderLists'; lists: string[] }

/** What one bulk change did, so it can be undone: the data just before it and just after it. */
export interface BulkUndo { before: PlannerData; after: PlannerData }

export const MAX_BULK = 50
export const BULK_UNREADABLE = "Gemini's answer could not be read. Try asking again, in other words."

export function bulkPrompt(request: string, data: PlannerData, today: DateString): string
export function parseBulk(text: string, data: PlannerData): BulkAction[]
export function describeBulk(action: BulkAction, data: PlannerData): string
export function startsTicked(action: BulkAction): boolean
export function applyBulk(data: PlannerData, actions: BulkAction[], newId: () => string, now: Date): PlannerData
export function undoBulk(undo: BulkUndo, current: PlannerData, now: Date): PlannerData
```
`list`, `task`, `from`, `into`, `tasks` and `lists` hold record ids.

## Rules
- **prompt**: `bulkPrompt` is exactly the Shape: the lines joined with `\n`. The lists are `liveLists(data)` in order as `{ id, name }`; the tasks are every live task (`live(data.tasks)`, done ones included) whose list is live, in order, as `{ id, list, title, done, due, starred, completed }`, where `list` is its `listId`, `starred` its `important`, and `completed` the first 10 characters of `completedAt`, or null. Notes and steps are not sent.
- **parse-json**: `parseBulk` reads the text from its first `[` to its last `]` (so a code fence or words around it do not matter) with `JSON.parse`. When there is no `[`, the text is not JSON, or it is not an array, it throws `PlannerError(BULK_UNREADABLE)`.
- **parse-keep**: it keeps, in order, only the entries that are a valid change, rebuilt with only the keys of their kind (others dropped), and at most `MAX_BULK` of them. A list id must be a live list's; a task id a live task's whose list is live; text must be a non-blank string, trimmed; a `due` must pass `isValidDate`. Per kind: `addTask` needs `list` and `title`, and keeps `due` only when valid; `editTask` needs `task` and at least one of `title` (text), `due` (a valid date, or null to clear it) and `important` (a boolean); `moveTask` needs `task` and a `list` that is not the task's own; `deleteTask` needs `task`; `addList` and `renameList` need `name` (and `renameList` its `list`); `deleteList` needs `list`; `mergeLists` needs `from` and `into`, different; `mergeTasks` needs `into` and `tasks`, an array of task ids, each different from `into` and without repeats, at least one; `orderLists` needs `lists` naming every live list exactly once. Anything else is dropped without a message.
- **describe**: `describeBulk` names records by name (a task by its title, a list by its name), each in double quotes:
  - `addTask`: `Add "Milk" to "Shopping"`, plus `, due 2027-03-04` when it has `due`.
  - `editTask`: `Change "Milk": ` then the parts in this order, joined with `, `: `rename it "Full cream milk"`; `due 2027-03-04`, or `no due date` for null; `star it` or `unstar it`.
  - `moveTask`: `Move "Milk" to "Home"`. `deleteTask`: `Delete the task "Milk"`.
  - `addList`: `Add the list "Garden"`. `renameList`: `Rename the list "Home" to "House"`.
  - `deleteList`: `Delete the list "Old" and its 3 tasks`, counting its live tasks, done ones included (`and its 1 task` for one); with none, `Delete the empty list "Old"`.
  - `mergeLists`: `Merge the list "Old" into "Home", moving its 3 tasks`, counted the same way (`moving its 1 task`); with none, `Merge the empty list "Old" into "Home"`.
  - `mergeTasks`: `Merge "Milk" and "Bread" into "Shopping run"`: the merged titles joined with `, ` and the last two with ` and `.
  - `orderLists`: `Put the lists in this order: "Home", "Shopping", "Work"`.
- **ticked**: `startsTicked` is false for `deleteTask` and `deleteList`, so nothing is deleted unless the person ticks it; true for every other kind.
- **apply**: `applyBulk` makes the changes in order, each with the function that already makes it, and returns the data after the last: `addTask(d, list, title, newId(), now, due ? { due } : undefined)`; `editTask(d, task, { only the keys given among title, due, important }, now)`; `moveTask` is `editTask(d, task, { listId: list }, now)`; `deleteTask(d, task, now)`; `addList(d, name, newId(), now)`; `renameList`; `deleteList(d, list, now)`; `orderLists(d, lists, now)`. `mergeLists` first moves each live task of `from` into `into` with `editTask`, then deletes `from`. `mergeTasks` adds, to the `into` task, for each other task in order: a step with its title (`addStep(d, into, title, newId(), now)`), then a step for each of its steps' titles; for each other task whose notes are not blank, the `into` task's notes become `notes + '\n\n' + title + ': ' + its notes` (or just `title + ': ' + its notes` when the `into` notes are blank), saved with `editTask`; then it deletes each other task. When any change throws (a list name already taken, say), the error goes up and no change is made: the caller's data is untouched.
- **undo**: `undoBulk(undo, current, now)` puts back, in `current`, every list and every task that differs between `undo.before` and `undo.after` (compared with `JSON.stringify`) or that is in `after` only. A record that was in `before` comes back as it was there, with `updatedAt: now.toISOString()` (replacing the one in `current`, or added at the end when `current` no longer has it). A record that is in `after` only (one the bulk change added) gets `deleted: true` and `updatedAt: now.toISOString()` in `current`. Everything else in `current` stays exactly as it is, so changes made since, here or on another device, are kept. The stamped time makes the undo win when copies are merged.
- **never-mutates**: no function changes its input.

## Shape
Every function is plain and synchronous. Import only with these static imports at the top, never `await import(...)`:
```ts
import type { DateString, PlannerData, PlannerList, Task } from './types.ts'
import { PlannerError, addList, deleteList, orderLists, renameList } from './lists.ts'
import { addTask, deleteTask, editTask, type TaskChanges } from './tasks.ts'
import { addStep } from './steps.ts'
import { liveLists } from './views.ts'
import { isValidDate } from '../shared/dates.ts'
import { live } from '../shared/records.ts'
```
Four parts Qwen got wrong before, written out exactly. Copy them line for line:
```ts
// parseBulk: the checks every kind uses. These lines go INSIDE parseBulk, as its first lines after reading the JSON, because they use its `data` argument
const listIds = new Set(liveLists(data).map((l) => l.id))
const isList = (id: unknown): id is string => typeof id === 'string' && listIds.has(id)
const isTask = (id: unknown): id is string =>
  typeof id === 'string' && live(data.tasks).some((t) => t.id === id && listIds.has(t.listId))
const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)
// addTask: never write a `due: undefined` key
//   const a: BulkAction = { kind: 'addTask', list, title }; if (typeof e.due === 'string' && isValidDate(e.due)) a.due = e.due
// orderLists: every live list exactly once
//   Array.isArray(e.lists) && e.lists.length === listIds.size && new Set(e.lists).size === listIds.size && e.lists.every(isList)

// describeBulk, editTask
//   return `Change "${title}": ` + parts.join(', ')

// applyBulk, mergeTasks: every call returns new data, so always reassign d
//   for (const id of a.tasks) {
//     const t = d.tasks.find((x) => x.id === id)!
//     d = addStep(d, a.into, t.title, newId(), now)
//     for (const st of t.steps) d = addStep(d, a.into, st.title, newId(), now)
//   }

// describeBulk, mergeLists (n = live tasks in `from`, done ones included)
//   n === 0 ? `Merge the empty list "${from}" into "${into}"`
//           : `Merge the list "${from}" into "${into}", moving its ${n} task${n === 1 ? '' : 's'}`

// undoBulk: run this helper on the lists and on the tasks, with stamp = now.toISOString()
function putBack<T extends { id: string; updatedAt: string; deleted?: boolean }>(before: T[], after: T[], current: T[], stamp: string): T[] {
  const was = new Map(before.map((r) => [r.id, r]))
  const out = [...current]
  for (const a of after) {
    const b = was.get(a.id)
    if (b && JSON.stringify(b) === JSON.stringify(a)) continue
    const back: T = b ? { ...b, updatedAt: stamp } : { ...(current.find((r) => r.id === a.id) ?? a), deleted: true, updatedAt: stamp }
    const i = out.findIndex((r) => r.id === a.id)
    if (i >= 0) out[i] = back
    else out.push(back)
  }
  return out
}
//   return { ...current, lists: putBack(undo.before.lists, undo.after.lists, current.lists, stamp), tasks: putBack(undo.before.tasks, undo.after.tasks, current.tasks, stamp) }
```
```ts
export function bulkPrompt(request: string, data: PlannerData, today: DateString): string {
  const lists = liveLists(data)
  const listIds = new Set(lists.map((l) => l.id))
  const tasks = live(data.tasks).filter((t) => listIds.has(t.listId)).map((t) => ({
    id: t.id, list: t.listId, title: t.title, done: t.done, due: t.due, starred: t.important,
    completed: t.completedAt === null ? null : t.completedAt.slice(0, 10),
  }))
  return [
    'You help a person change their to-do lists in the app Planner. Today is ' + today + '.',
    'Their request: ' + request.trim(),
    'Their lists, as JSON: ' + JSON.stringify(lists.map((l) => ({ id: l.id, name: l.name }))),
    'Their tasks, as JSON: ' + JSON.stringify(tasks),
    'Answer with only a JSON array of changes, and nothing else. Each change is one of these, using the ids above:',
    '{"kind":"addTask","list":"<list id>","title":"<title>","due":"<YYYY-MM-DD, optional>"}',
    '{"kind":"editTask","task":"<task id>","title":"<new title, optional>","due":"<YYYY-MM-DD, or null to clear it, optional>","important":<true or false, optional>}',
    '{"kind":"moveTask","task":"<task id>","list":"<list id>"}',
    '{"kind":"deleteTask","task":"<task id>"}',
    '{"kind":"addList","name":"<name>"}',
    '{"kind":"renameList","list":"<list id>","name":"<new name>"}',
    '{"kind":"deleteList","list":"<list id>"}',
    '{"kind":"mergeLists","from":"<list id>","into":"<list id>"}',
    '{"kind":"mergeTasks","tasks":["<task id>"],"into":"<task id>"}',
    '{"kind":"orderLists","lists":["<every list id, in the new order>"]}',
    'Make only the changes the request asks for. If nothing should change, answer [].',
  ].join('\n')
}
```

## Out of scope
Asking Gemini (the page does that with `askGemini`), the screen (`BulkView.tsx`), undoing more than the last bulk change.
