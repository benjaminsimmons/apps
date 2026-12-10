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

## Out of scope
Validating input (the actions do that and show messages), steps (passed in as children).
