# planner bulkPrompt.ts

**File:** `src/planner/bulkPrompt.ts`
**Tests:** `tests/planner-bulkPrompt.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/shared/records.ts`, `src/planner/bulkTaskFields.ts`

## Purpose
The request Planner sends Gemini for bulk changes.

## Interface
```ts
export function bulkPrompt(request: string, data: PlannerData, today: DateString): string
```

## Rules
- **prompt**: `bulkPrompt` is the lines joined with `\n` ("Allow Gemini to get and suggest changes for all task fields"). The lists are `liveLists(data)` in order as `{ id, name, area }` (`area` its `areaId`); then the live areas as `{ id, name }`, the live Focus plans as `{ id, name, goal, start, end, finished }`, and `bulkFields(data)` as `{ id, name, type, options }` (`options` only when the field has them). The tasks are every live task (done ones included) whose list is live, in order, each as `taskForPrompt(task, data)`: every field it has, notes and steps too, never an attachment folder.
- **changes**: one line per kind, `setListArea` straight after `renameList`; the `editTask` line names every field of `BulkTaskFields`. Then a line saying to give only the fields that change, that null (or `""` for notes, doneWhen and priority) clears one, that custom values go under the field's id, and that steps cannot be changed here; then the closing line. The test holds the exact lines.
## Out of scope
Sending it.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { DateString, PlannerData } from './types.ts'
import { liveLists } from './views.ts'
import { live } from '../shared/records.ts'
import { bulkFields, taskForPrompt } from './bulkTaskFields.ts'

export function bulkPrompt(request: string, data: PlannerData, today: DateString): string {
  const lists = liveLists(data)
  const listIds = new Set(lists.map((l) => l.id))
  const tasks = live(data.tasks).filter((t) => listIds.has(t.listId)).map((t) => taskForPrompt(t, data))
  const plans = live(data.plans).map((p) => ({ id: p.id, name: p.name, goal: p.goal, start: p.start, end: p.end, finished: p.finished }))
  const fields = bulkFields(data).map((f) => ({ id: f.id, name: f.name, type: f.type, ...(f.options ? { options: f.options } : {}) }))
  return [
    'You help a person change their to-do lists in the app Planner. Today is ' + today + '.',
    'Their request: ' + request.trim(),
    'Their lists, as JSON: ' + JSON.stringify(lists.map((l) => ({ id: l.id, name: l.name, area: l.areaId }))),
    'Their areas, as JSON: ' + JSON.stringify(live(data.areas).map((a) => ({ id: a.id, name: a.name }))),
    'Their Focus plans, as JSON: ' + JSON.stringify(plans),
    'Their custom fields, as JSON: ' + JSON.stringify(fields),
    'Their tasks, as JSON: ' + JSON.stringify(tasks),
    'Answer with only a JSON array of changes, and nothing else. Each change is one of these, using the ids above:',
    '{"kind":"addTask","list":"<list id>","title":"<title>","due":"<YYYY-MM-DD, optional>"}',
    '{"kind":"editTask","task":"<task id>","title":"<new title>","due":"<YYYY-MM-DD or null>","important":<true or false>,"done":<true or false>,"notes":"<text>","doneWhen":"<text>","priority":"<high, medium, low or \'\'>","focus":"<Focus plan id or null>","size":"<H, M, L or null>","remind":"<YYYY-MM-DDTHH:MM or null>","repeat":"<none, daily, weekdays, weekly, monthly or yearly>","tokenEstimate":<whole number or null>,"tokensActual":<whole number or null>,"custom":{"<custom field id>":<value or null>}}',
    '{"kind":"moveTask","task":"<task id>","list":"<list id>"}',
    '{"kind":"deleteTask","task":"<task id>"}',
    '{"kind":"addList","name":"<name>"}',
    '{"kind":"renameList","list":"<list id>","name":"<new name>"}',
    '{"kind":"setListArea","list":"<list id>","area":"<area id, or null for no area>"}',
    '{"kind":"deleteList","list":"<list id>"}',
    '{"kind":"mergeLists","from":"<list id>","into":"<list id>"}',
    '{"kind":"mergeTasks","tasks":["<task id>"],"into":"<task id>"}',
    '{"kind":"orderLists","lists":["<every list id, in the new order>"]}',
    'In an editTask, give only the fields that should change. null clears a field, as does "" for notes, doneWhen and priority. Custom field values go under the field\'s id: a choice field takes one of its options, a check field true or false. Steps cannot be changed here.',
    'Make only the changes the request asks for. If nothing should change, answer [].',
  ].join('\n')
}
```
