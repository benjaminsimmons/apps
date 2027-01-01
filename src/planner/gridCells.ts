import type { LayoutField, PlannerData, Task } from './types.ts'
import type { TaskChanges } from './tasks.ts'
import { live } from '../shared/records.ts'
import { liveLists } from './views.ts'
import { SIZES } from './estimates.ts'
import { customKey, liveFields, optionsFor, valueText } from './customFields.ts'
import { cellText } from './query.ts'
import { plansFor } from './plannerOnly.ts'
import { WAITING } from './waiting.ts'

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
export function cellEditor(data: PlannerData, task: Task, field: LayoutField | 'title', app = 'planner'): CellEditor {
  switch (field) {
    case 'title': return { kind: 'text', value: task.title }
    case 'list': return { kind: 'choice', value: task.listId, options: named(liveLists(data)) }
    case 'due': return { kind: 'date', value: task.due ?? '' }
    case 'remind': return { kind: 'datetime', value: task.remind ?? '' }
    case 'repeat': return task.repeat === 'custom' ? NONE : { kind: 'choice', value: task.repeat, options: REPEATS }
    case 'notes': return { kind: 'text', value: task.notes }
    case 'doneWhen': return { kind: 'text', value: task.doneWhen ?? '' }
    case 'waiting': return { kind: 'choice', value: task.waiting ?? '', options: [{ value: '', label: 'Nothing' }, ...WAITING.map(([value, label]) => ({ value, label }))] }
    case 'priority': return { kind: 'choice', value: task.priority, options: PRIORITY_OPTIONS }
    case 'focus': {
      // The app's open plans (sprints in App Builder), and the task's own plan even once it has finished, so the cell can show it.
      const plans = live(plansFor(data, app, task.focusId)).filter((p) => !p.finished || p.id === task.focusId)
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
    case 'waiting': return { waiting: orNull as TaskChanges['waiting'] }
    case 'priority': return { priority: text as TaskChanges['priority'] }
    case 'focus': return { focusId: orNull }
    case 'size': return { estimate: orNull as TaskChanges['estimate'] }
    case 'tokens': return { tokenEstimate: text }
  }
  return field.startsWith('custom:') ? { custom: { [field.slice('custom:'.length)]: typeof value === 'boolean' ? (value ? 'yes' : null) : orNull } } : {}
}
