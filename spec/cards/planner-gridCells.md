# planner gridCells.ts

**File:** `src/planner/gridCells.ts`
**Tests:** `tests/planner-gridCells.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/tasks.ts`, `src/shared/records.ts`, `src/planner/views.ts`, `src/planner/estimates.ts`, `src/planner/customFields.ts`, `src/planner/query.ts`, `src/planner/waiting.ts`

## Purpose
How each field of a grid cell is changed in place ("Grid view should allow in place editing of data"): the control a cell uses with the value it holds, and the task change a new value makes, as pure functions.

## Rules
- **kinds**: `cellEditor(data, task, field)` gives `{ kind, value, options? }`. Title, notes, Done when, tokens, and text and link fields are `text`; Due date and date fields `date`; Reminder `datetime`; number fields `number` (their value as text); check boxes `check` (true or false); List, Repeat, Priority, Focus plan, Size and drop-down fields `choice`. A custom repeat, Steps, Spec cards and branch, attachments and a deleted field are `none`, changed in Task details only.
- **options**: List offers the live lists; Repeat the six plain repeats; Priority No priority, High, Medium, Low; Focus plan "No Focus plan" then the open plans, with the task's own plan even when finished; Size "No size", H, M, L; a drop-down field "None" then `optionsFor` its value.
- **changes**: `cellChanges(field, value)` gives the `TaskChanges` for `editTask`: blank text clears a date, reminder, Focus plan, size or custom value (null); a check box saves `'yes'` when ticked and null when not; a custom field's value goes under `custom` by its id, as typed; a `none` field gives `{}`.
- **waiting** ("Show what Claude is waiting for me to review and approve"): `waiting` is a `choice` of Nothing (`''`), Plan to approve and Build to check; its change is `{ waiting: value }`, null when blank.

## Out of scope
Custom repeats, steps, spec cards, branches and attachments, which have their own boxes in Task details.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { cellText } from './query.ts'

=======
import { cellText } from './query.ts'
import { WAITING } from './waiting.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
    case 'doneWhen': return { kind: 'text', value: task.doneWhen ?? '' }
    case 'priority': return { kind: 'choice', value: task.priority, options: PRIORITY_OPTIONS }
=======
    case 'doneWhen': return { kind: 'text', value: task.doneWhen ?? '' }
    case 'waiting': return { kind: 'choice', value: task.waiting ?? '', options: [{ value: '', label: 'Nothing' }, ...WAITING.map(([value, label]) => ({ value, label }))] }
    case 'priority': return { kind: 'choice', value: task.priority, options: PRIORITY_OPTIONS }
>>>>>>> REPLACE
<<<<<<< SEARCH
    case 'doneWhen': return { doneWhen: text }
    case 'priority': return { priority: text as TaskChanges['priority'] }
=======
    case 'doneWhen': return { doneWhen: text }
    case 'waiting': return { waiting: orNull as TaskChanges['waiting'] }
    case 'priority': return { priority: text as TaskChanges['priority'] }
>>>>>>> REPLACE
```
