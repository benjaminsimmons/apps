# planner bulkPrompt.ts

**File:** `src/planner/bulkPrompt.ts`
**Tests:** `tests/planner-bulkPrompt.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/shared/records.ts`, `src/planner/bulkTaskFields.ts`, `src/planner/bulkTaskPrompt.ts`, `src/planner/layouts.ts`, `src/planner/query.ts`

## Purpose
The request Planner sends Gemini for bulk changes.

## Interface
```ts
export function bulkPrompt(request: string, data: PlannerData, today: DateString): string
```

## Rules
- **prompt**: `bulkPrompt` is the lines joined with `\n` ("Allow Gemini to get and suggest changes for all task fields"). The lists are `liveLists(data)` in order as `{ id, name, area }` (`area` its `areaId`); then the live areas as `{ id, name }`, the live Focus plans as `{ id, name, goal, start, end, finished }`, and `bulkFields(data)` as `{ id, name, type, options }` (`options` only when the field has them). The tasks are every live task (done ones included) whose list is live, in order, each as `taskForPrompt(task, data)` from `bulkTaskPrompt.ts`: every field it has, notes and steps too, never an attachment folder.
- **changes**: one line per kind, `setListArea` straight after `renameList`; the `editTask` line names every field of `BulkTaskFields`. Then a line saying to give only the fields that change, that null (or `""` for notes, doneWhen and priority) clears one, that custom values go under the field's id, and that steps cannot be changed here; then the closing line. The test holds the exact lines.
- **propose** ("Allow Gemini to alter settings"): after the tasks, lines with the settings (`extras`, `moveButtons` as a boolean, `repo` or `''`), the task layouts (id, name, fields) and the live saved searches (id, name, done, groups, and show and layoutId when set), each as JSON; after the orderLists line, the propose line, a line listing the four change shapes, and a line saying these cannot be changed directly but only proposed, for the person to accept in Settings.
- **waiting** ("Planner: bulk set Waiting for you from search results"): the `editTask` line has `"waiting":"<plan, build or null>"` straight after `"doneWhen":"<text>"`, and the line on giving only the fields that change ends `The waiting field says what waits for the person: "plan" a plan to approve, "build" a build to check, or null for nothing.`

## Out of scope
Sending it.

## Exact code
Written against the current file; the runner applies it and runs the checks.

```
<<<<<<< SEARCH
import { bulkFields, taskForPrompt } from './bulkTaskFields.ts'
=======
import { bulkFields } from './bulkTaskFields.ts'
import { taskForPrompt } from './bulkTaskPrompt.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
    '{"kind":"editTask","task":"<task id>","title":"<new title>","due":"<YYYY-MM-DD or null>","important":<true or false>,"done":<true or false>,"notes":"<text>","doneWhen":"<text>","priority":"<high, medium, low or \'\'>","focus":"<Focus plan id or null>","size":"<H, M, L or null>","remind":"<YYYY-MM-DDTHH:MM or null>","repeat":"<none, daily, weekdays, weekly, monthly or yearly>","tokenEstimate":<whole number or null>,"tokensActual":<whole number or null>,"custom":{"<custom field id>":<value or null>}}',
=======
    '{"kind":"editTask","task":"<task id>","title":"<new title>","due":"<YYYY-MM-DD or null>","important":<true or false>,"done":<true or false>,"notes":"<text>","doneWhen":"<text>","waiting":"<plan, build or null>","priority":"<high, medium, low or \'\'>","focus":"<Focus plan id or null>","size":"<H, M, L or null>","remind":"<YYYY-MM-DDTHH:MM or null>","repeat":"<none, daily, weekdays, weekly, monthly or yearly>","tokenEstimate":<whole number or null>,"tokensActual":<whole number or null>,"custom":{"<custom field id>":<value or null>}}',
>>>>>>> REPLACE
<<<<<<< SEARCH
    'In an editTask, give only the fields that should change. null clears a field, as does "" for notes, doneWhen and priority. Custom field values go under the field\'s id: a choice field takes one of its options, a check field true or false. Steps cannot be changed here.',
=======
    'In an editTask, give only the fields that should change. null clears a field, as does "" for notes, doneWhen and priority. Custom field values go under the field\'s id: a choice field takes one of its options, a check field true or false. Steps cannot be changed here. The waiting field says what waits for the person: "plan" a plan to approve, "build" a build to check, or null for nothing.',
>>>>>>> REPLACE
```
