# planner bulkPrompt.ts

**File:** `src/planner/bulkPrompt.ts`
**Tests:** `tests/planner-bulkPrompt.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/shared/records.ts`

## Purpose
The request Planner sends Gemini for bulk changes.

## Interface
```ts
export function bulkPrompt(request: string, data: PlannerData, today: DateString): string
```

## Rules
- **prompt**: `bulkPrompt` is the lines joined with `\n`. The lists are `liveLists(data)` in order as `{ id, name }`; the tasks are every live task (`live(data.tasks)`, done ones included) whose list is live, in order, as `{ id, list, title, done, due, starred, completed }`, where `list` is its `listId`, `starred` its `important`, and `completed` the first 10 characters of `completedAt`, or null. Notes and steps are not sent.

## Out of scope
Sending it.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { DateString, PlannerData } from './types.ts'
import { liveLists } from './views.ts'
import { live } from '../shared/records.ts'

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
