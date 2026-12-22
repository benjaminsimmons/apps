# planner bulkPrompt.ts

**File:** `src/planner/bulkPrompt.ts`
**Tests:** `tests/planner-bulkPrompt.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/shared/records.ts`, `src/planner/bulkTaskFields.ts`, `src/planner/layouts.ts`, `src/planner/query.ts`

## Purpose
The request Planner sends Gemini for bulk changes.

## Interface
```ts
export function bulkPrompt(request: string, data: PlannerData, today: DateString): string
```

## Rules
- **prompt**: `bulkPrompt` is the lines joined with `\n` ("Allow Gemini to get and suggest changes for all task fields"). The lists are `liveLists(data)` in order as `{ id, name, area }` (`area` its `areaId`); then the live areas as `{ id, name }`, the live Focus plans as `{ id, name, goal, start, end, finished }`, and `bulkFields(data)` as `{ id, name, type, options }` (`options` only when the field has them). The tasks are every live task (done ones included) whose list is live, in order, each as `taskForPrompt(task, data)`: every field it has, notes and steps too, never an attachment folder.
- **changes**: one line per kind, `setListArea` straight after `renameList`; the `editTask` line names every field of `BulkTaskFields`. Then a line saying to give only the fields that change, that null (or `""` for notes, doneWhen and priority) clears one, that custom values go under the field's id, and that steps cannot be changed here; then the closing line. The test holds the exact lines.
- **propose** ("Allow Gemini to alter settings"): after the tasks, lines with the settings (`extras`, `moveButtons` as a boolean, `repo` or `''`), the task layouts (id, name, fields) and the live saved searches (id, name, done, groups, and show and layoutId when set), each as JSON; after the orderLists line, the propose line, a line listing the four change shapes, and a line saying these cannot be changed directly but only proposed, for the person to accept in Settings.

## Out of scope
Sending it.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { bulkFields, taskForPrompt } from './bulkTaskFields.ts'

=======
import { bulkFields, taskForPrompt } from './bulkTaskFields.ts'
import { layouts } from './layouts.ts'
import { liveSearches } from './query.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  const plans = live(data.plans).map((p) => ({ id: p.id, name: p.name, goal: p.goal, start: p.start, end: p.end, finished: p.finished }))
  const fields = bulkFields(data).map((f) => ({ id: f.id, name: f.name, type: f.type, ...(f.options ? { options: f.options } : {}) }))
=======
  const plans = live(data.plans).map((p) => ({ id: p.id, name: p.name, goal: p.goal, start: p.start, end: p.end, finished: p.finished }))
  const s = data.settings
  const settings = { extras: s.extras, moveButtons: s.moveButtons === true, repo: s.repo ?? '' }
  const searches = liveSearches(data).map((x) => ({ id: x.id, name: x.name, done: x.done, groups: x.groups, ...(x.show !== undefined && { show: x.show }), ...(x.layoutId != null && { layoutId: x.layoutId }) }))
  const fields = bulkFields(data).map((f) => ({ id: f.id, name: f.name, type: f.type, ...(f.options ? { options: f.options } : {}) }))
>>>>>>> REPLACE
<<<<<<< SEARCH
    'Their tasks, as JSON: ' + JSON.stringify(tasks),
    'Answer with only a JSON array of changes, and nothing else. Each change is one of these, using the ids above:',
=======
    'Their tasks, as JSON: ' + JSON.stringify(tasks),
    'Their settings, as JSON: ' + JSON.stringify(settings),
    'Their task layouts, as JSON: ' + JSON.stringify(layouts(data).map((l) => ({ id: l.id, name: l.name, fields: l.fields }))),
    'Their saved searches, as JSON: ' + JSON.stringify(searches),
    'Answer with only a JSON array of changes, and nothing else. Each change is one of these, using the ids above:',
>>>>>>> REPLACE
<<<<<<< SEARCH
    '{"kind":"orderLists","lists":["<every list id, in the new order>"]}',
    'In an editTask, give only the fields that should change. null clears a field, as does "" for notes, doneWhen and priority. Custom field values go under the field\'s id: a choice field takes one of its options, a check field true or false. Steps cannot be changed here.',
=======
    '{"kind":"orderLists","lists":["<every list id, in the new order>"]}',
    '{"kind":"propose","why":"<one sentence>","change":<one change below>}',
    'A change to propose is one of: {"kind":"setting","setting":"extras" or "moveButtons","value":<true or false>}, {"kind":"setting","setting":"repo","value":"<owner/name, or \'\' to stop linking>"}, {"kind":"layout","name":"<name>","fields":["<list, due, remind, repeat, notes, doneWhen, priority, focus, size, tokens, code, steps or custom:<field id>>"],"layoutId":"<layout id, to change that one>"}, {"kind":"search","name":"<name>","done":"<open, done or all>","groups":[[<conditions, as in the saved searches above>]],"searchId":"<saved search id, to change that one>"}.',
    'Settings, task layouts and saved searches cannot be changed directly: propose the change, and the person accepts it in Settings. Leave out layoutId or searchId to add a new one.',
    'In an editTask, give only the fields that should change. null clears a field, as does "" for notes, doneWhen and priority. Custom field values go under the field\'s id: a choice field takes one of its options, a check field true or false. Steps cannot be changed here.',
>>>>>>> REPLACE
```
