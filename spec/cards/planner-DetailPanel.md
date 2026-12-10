# planner DetailPanel.tsx

**File:** `src/planner/DetailPanel.tsx`
**Tests:** `tests/planner-DetailPanel.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/tasks.ts`

## Purpose
The panel that opens beside the list when a task is picked, as in Microsoft To Do: add it to My Day, set a due date,
a reminder and a repeat, move it to another list, write notes, and (with the planning extras) set a priority and a Focus plan.
The parent gives it `key={task.id}`, so its fields start again from the task each time another task is opened.

## Interface
```ts
import type { JSX, ReactNode } from 'react'
import type { DateString, FocusPlan, PlannerList, Task } from './types.ts'
import type { TaskChanges } from './tasks.ts'

export interface DetailPanelProps {
  task: Task
  lists: PlannerList[]
  plans: FocusPlan[]
  extras: boolean
  today: DateString
  onSave: (changes: TaskChanges) => boolean
  onMyDay: () => void
  onDelete: () => void
  onClose: () => void
  onReminderFile: () => void
  children?: ReactNode
}

export function DetailPanel(props: DetailPanelProps): JSX.Element
```

## Rules
- **panel**: an `<aside className="detail" aria-labelledby="detail-title">` starting with `<h2 id="detail-title">` reading `Task details`.
- **buttons**: then, all `type="button"`: `Add to My Day` (or `Remove from My Day` when `task.myDay` equals `today`) calling `onMyDay`; `Download reminder` calling `onReminderFile`, only when `task.remind` is not null; `Delete task` calling `onDelete`; `Close` calling `onClose`. Styles, by `className`, each a fixed string, never worked out from state: the My Day button is always `className="secondary"`, whether it reads `Add to My Day` or `Remove from My Day`; `Download reminder` and `Close` are `className="secondary"`; `Delete task` is `className="danger"`. Only `Save changes` keeps the main blue style, with no `className`.
  Example: `<button type="button" className="secondary" onClick={props.onMyDay}>{inMyDay ? 'Remove from My Day' : 'Add to My Day'}</button>`.
- **fields**: then a `<form className="detail-form">` with these fields, each with a visible `<label htmlFor>`, each starting from the task's value (null shows as `''`), with no `required` attribute:
  `Title` (`<input id="detail-title-input" type="text">`), `List` (`<select id="detail-list">`, one `<option value={list.id}>` per list in `lists`, showing its name), `Due date` (`<input id="detail-due" type="date">`), `Reminder` (`<input id="detail-remind" type="datetime-local">`), `Repeat` (`<select id="detail-repeat">` with options `none` `Does not repeat`, `daily` `Every day`, `weekdays` `Every weekday`, `weekly` `Every week`, `monthly` `Every month`, `yearly` `Every year`), `Notes` (`<textarea id="detail-notes">`).
- **extras-fields**: only when `extras` is true, after Notes: `Priority` (`<select id="detail-priority">`: `''` `No priority`, `high` `High`, `medium` `Medium`, `low` `Low`) and `Focus plan` (`<select id="detail-focus">`: `''` `Not in a Focus plan`, then one option per plan in `plans` that is not finished and not deleted, showing its name).
- **save**: the form ends with `<button type="submit">` reading `Save changes`. Submitting calls `preventDefault()` and `onSave` with `{ title, listId, due, remind, repeat, notes }` from the fields, where an empty due date or reminder becomes null; when `extras` is true it also includes `priority` and `focusId` (an empty Focus plan becomes null).
- **children**: `children` (the steps) come after the form.
- **saved-note**: after `Save changes` when `onSave` returns true, a `<p role="status">` at the end of the form reads `Changes saved.`; it goes again when any field changes.
- **close-saves**: `Close` never loses edits. When any field differs from the task (compare `JSON.stringify(changes())` with `JSON.stringify(start)` as in the Shape), `Close` first calls `onSave(changes())` and calls `onClose` only when that returns true (when it returns false the panel stays open and the page shows why). With nothing changed it just calls `onClose`.
- **escape**: pressing Escape anywhere inside the `<aside>` does what `Close` does. Do this with React's `onKeyDown={onKeyDown}` prop on the `<aside>` itself, exactly as in the Shape; never with `useEffect`, `document.querySelector` or `addEventListener`.
- **delete-confirm**: `Delete task` does not delete at once. It is replaced by a `<p>` reading `Delete this task? This cannot be undone.`, a `type="button"` button `Yes, delete this task` with `className="danger"` that calls `onDelete`, and a `type="button"` button `Keep it` with `className="secondary"` that brings `Delete task` back.

## Shape
```tsx
const changes = (): TaskChanges => {
  const c: TaskChanges = { title, listId, due: due === '' ? null : due, remind: remind === '' ? null : remind, repeat, notes }
  if (props.extras) { c.priority = priority; c.focusId = focusId === '' ? null : focusId }
  return c
}
// `start` is worked out once, from the task, exactly as `changes()` would give it before any edit:
const [start] = useState(() => JSON.stringify(changes()))
const close = () => {
  if (JSON.stringify(changes()) === start) { props.onClose(); return }
  if (props.onSave(changes())) props.onClose()
}
const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
// <aside className="detail" aria-labelledby="detail-title" onKeyDown={onKeyDown}>
// The buttons, in this order, straight after the <h2> (all four kinds always written out; Close is never left out):
<button type="button" className="secondary" onClick={props.onMyDay}>{inMyDay ? 'Remove from My Day' : 'Add to My Day'}</button>
{props.task.remind !== null && <button type="button" className="secondary" onClick={props.onReminderFile}>Download reminder</button>}
{confirming ? (
  <>
    <p>Delete this task? This cannot be undone.</p>
    <button type="button" className="danger" onClick={props.onDelete}>Yes, delete this task</button>
    <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep it</button>
  </>
) : (
  <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete task</button>
)}
<button type="button" className="secondary" onClick={close}>Close</button>
```
`useState` reads `changes()` only on the first render, because the function form runs once; `changes` is declared before it, after the field states.
`KeyboardEvent` is React's: `import { type KeyboardEvent } from 'react'`. A saved note uses `const [saved, setSaved] = useState(false)`, set to true when `onSave` returns true on submit and back to false in every field's `onChange`.

## Out of scope
Validating input (the actions do that and show messages), steps (passed in as children).
