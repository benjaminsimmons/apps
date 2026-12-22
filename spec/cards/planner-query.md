# planner query.ts

**File:** `src/planner/query.ts`
**Tests:** `tests/planner-query.test.ts`, `tests/planner-attachmentField.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/planner/customFields.ts`, `src/planner/layouts.ts`, `src/planner/lists.ts`, `src/planner/dates.ts`, `src/planner/transfer.ts`, `src/shared/records.ts`, `src/planner/waiting.ts`

## Purpose
Advanced search: the fields a condition can test, what is wrong with a condition, which tasks a search finds, saved searches, and the grid's columns and cells.

## Rules
- **fields**: Planner's own fields, then each live custom field, each with its kind and, for a drop-down, its options.
- **match**: a task matches when it matches every condition of any group; Done applies to the whole search; a condition with a problem matches nothing.
- **saved**: each saved search is a record with its own change time; a name must be unique.
- **attachment**: an attachment field is searched as text, like a link.
- **code-cell** ("Planner: link a task's spec cards and branch"): a grid cell for `code` is the branch then the spec card names, the ones there, joined with `, `.
- **grid-columns** ("In grid view the fields displayed should match the chosen layout"): `gridColumns(data, layoutId)` gives one column for each field of the layout, in its order, Steps included; with no layout or one that is gone, every built-in field then every live custom field. With the extras off the planning fields are left out, as Task details leaves them out. A Steps cell is "<done> of <all>", blank when there are none.
- **waiting** ("Show what Claude is waiting for me to review and approve"): `searchFields` has `waiting`, "Waiting for Ben", a choice of Plan to approve (`plan`), Build to check (`build`) and Nothing (`''`), after Starred; a task's value is `[task.waiting ?? '']`. Its grid cell is `waitingText(task)`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { isValidDate, repeatText } from './dates.ts'

=======
import { isValidDate, repeatText } from './dates.ts'
import { WAITING, waitingText } from './waiting.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
    { key: 'important', label: 'Starred', kind: 'check' },
    ...liveFields(data).map((f): SearchField => ({
=======
    { key: 'important', label: 'Starred', kind: 'check' },
    { key: 'waiting', label: 'Waiting for Ben', kind: 'choice', options: [...WAITING.map(([value, label]) => ({ value, label })), { value: '', label: 'Nothing' }] },
    ...liveFields(data).map((f): SearchField => ({
>>>>>>> REPLACE
<<<<<<< SEARCH
    case 'important': return task.important
  }
=======
    case 'important': return task.important
    case 'waiting': return [task.waiting ?? '']
  }
>>>>>>> REPLACE
<<<<<<< SEARCH
    case 'doneWhen': return task.doneWhen ?? ''
    case 'priority': return task.priority
=======
    case 'doneWhen': return task.doneWhen ?? ''
    case 'waiting': return waitingText(task)
    case 'priority': return task.priority
>>>>>>> REPLACE
```
