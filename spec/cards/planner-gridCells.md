# planner gridCells.ts

**File:** `src/planner/gridCells.ts`
**Tests:** `tests/planner-gridCells.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/tasks.ts`, `src/shared/records.ts`, `src/planner/views.ts`, `src/planner/estimates.ts`, `src/planner/customFields.ts`, `src/planner/query.ts`

## Purpose
How each field of a grid cell is changed in place ("Grid view should allow in place editing of data"): the control a cell uses with the value it holds, and the task change a new value makes, as pure functions.

## Rules
- **kinds**: `cellEditor(data, task, field)` gives `{ kind, value, options? }`. Title, notes, Done when, tokens, and text and link fields are `text`; Due date and date fields `date`; Reminder `datetime`; number fields `number` (their value as text); check boxes `check` (true or false); List, Repeat, Priority, Focus plan, Size and drop-down fields `choice`. A custom repeat, Steps, Spec cards and branch, attachments and a deleted field are `none`, changed in Task details only.
- **options**: List offers the live lists; Repeat the six plain repeats; Priority No priority, High, Medium, Low; Focus plan "No Focus plan" then the open plans, with the task's own plan even when finished; Size "No size", H, M, L; a drop-down field "None" then `optionsFor` its value.
- **changes**: `cellChanges(field, value)` gives the `TaskChanges` for `editTask`: blank text clears a date, reminder, Focus plan, size or custom value (null); a check box saves `'yes'` when ticked and null when not; a custom field's value goes under `custom` by its id, as typed; a `none` field gives `{}`.

## Out of scope
Custom repeats, steps, spec cards, branches and attachments, which have their own boxes in Task details.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { LayoutField, PlannerData, Task } from './types.ts'
import type { TaskChanges } from './tasks.ts'
import { live } from '../shared/records.ts'
import { liveLists } from './views.ts'
import { SIZES } from './estimates.ts'
import { customKey, liveFields, optionsFor, valueText } from './customFields.ts'
import { cellText } from './query.ts'

/** How a grid cell is changed: a text box, a date, a date and time, a number, a drop-down, a check box, or not at all. */
export type CellKind = 'text' | 'date' | 'datetime' | 'number' | 'choice' | 'check' | 'none'
export interface CellOption { value: string; label: string }
/** What a cell edits and what it holds now; `none` cells show `cellText`. */
export interface CellEditor { kind: CellKind; value: string | boolean; options?: CellOption[] }

const NONE: CellEditor = { kind: 'none', value: '' }
const REPEATS: CellOption[] = [
  { value: 'none', label: 'Does not repeat' }, { value: 'daily', label: 'Every day' }, { value: 'weekdays', label: 'Every weekday' },
  { value: 'weekly', label: 'Every week' }, { value: 'monthly', label: 'Every month' }, { value: 'yearly', label: 'Every year' },
]
const PRIORITY_OPTIONS: CellOption[] = [{ value: '', label: 'No priority' }, { value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' }]
const named = (records: { id: string; name: string }[]): CellOption[] => records.map((r) => ({ value: r.id, label: r.name }))

/** How the task's field is changed in its grid cell: `title` and the fields of a layout. A custom repeat, Steps, the code links and attachments are changed in Task details only. */
export function cellEditor(data: PlannerData, task: Task, field: LayoutField | 'title'): CellEditor {
  switch (field) {
    case 'title': return { kind: 'text', value: task.title }
    case 'list': return { kind: 'choice', value: task.listId, options: named(liveLists(data)) }
    case 'due': return { kind: 'date', value: task.due ?? '' }
    case 'remind': return { kind: 'datetime', value: task.remind ?? '' }
    case 'repeat': return task.repeat === 'custom' ? NONE : { kind: 'choice', value: task.repeat, options: REPEATS }
    case 'notes': return { kind: 'text', value: task.notes }
    case 'doneWhen': return { kind: 'text', value: task.doneWhen ?? '' }
    case 'priority': return { kind: 'choice', value: task.priority, options: PRIORITY_OPTIONS }
    case 'focus': {
      // Open plans, and the task's own plan even once it has finished, so the cell can show it.
      const plans = live(data.plans).filter((p) => !p.finished || p.id === task.focusId)
      return { kind: 'choice', value: task.focusId ?? '', options: [{ value: '', label: 'No Focus plan' }, ...named(plans)] }
    }
    case 'size': return { kind: 'choice', value: task.estimate ?? '', options: [{ value: '', label: 'No size' }, ...SIZES.map((s) => ({ value: s.size, label: s.size }))] }
    case 'tokens': return { kind: 'text', value: cellText(data, task, 'tokens') }
    case 'code':
    case 'steps': return NONE
  }
  const custom = liveFields(data).find((f) => customKey(f.id) === field)
  if (custom === undefined) return NONE
  const value = task.custom?.[custom.id]
  switch (custom.type) {
    case 'check': return { kind: 'check', value: value === true }
    case 'choice': return { kind: 'choice', value: valueText(custom, value), options: [{ value: '', label: 'None' }, ...optionsFor(custom, value).map((o) => ({ value: o, label: o }))] }
    case 'number': return { kind: 'number', value: valueText(custom, value) }
    case 'date': return { kind: 'date', value: valueText(custom, value) }
    case 'attachment': return NONE
    default: return { kind: 'text', value: valueText(custom, value) }
  }
}

/** The change a cell's new value makes, for `editTask`; blank clears a field. */
export function cellChanges(field: LayoutField | 'title', value: string | boolean): TaskChanges {
  const text = typeof value === 'string' ? value : ''
  const orNull = text === '' ? null : text
  switch (field) {
    case 'title': return { title: text }
    case 'list': return { listId: text }
    case 'due': return { due: orNull }
    case 'remind': return { remind: orNull }
    case 'repeat': return { repeat: text as TaskChanges['repeat'] }
    case 'notes': return { notes: text }
    case 'doneWhen': return { doneWhen: text }
    case 'priority': return { priority: text as TaskChanges['priority'] }
    case 'focus': return { focusId: orNull }
    case 'size': return { estimate: orNull as TaskChanges['estimate'] }
    case 'tokens': return { tokenEstimate: text }
  }
  return field.startsWith('custom:') ? { custom: { [field.slice('custom:'.length)]: typeof value === 'boolean' ? (value ? 'yes' : null) : orNull } } : {}
}
```
