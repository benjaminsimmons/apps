# planner TaskRow.tsx

**File:** `src/planner/TaskRow.tsx`
**Tests:** `tests/planner-TaskRow.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/dates.ts`, `src/planner/estimates.ts`, `src/shared/Icon.tsx`, `src/planner/useDragOrder.ts`, `src/planner/rowFacts.ts`

## Purpose
One task in a list: a round tick box, the title (which opens the task's details), a line of small facts, and a star for Important.

## Interface
```ts
import type { JSX } from 'react'
import type { DateString, Task } from './types.ts'
import type { DragRowProps } from './useDragOrder.ts'

export interface TaskRowProps {
  task: Task
  listName: string | null
  /** The name of the task's Focus plan, shown small at the bottom right; null or left out shows none. */
  planName?: string | null
  today: DateString
  selected: boolean
  onToggle: (taskId: string) => void
  onImportant: (taskId: string) => void
  onOpen: (taskId: string) => void
  /** True for the task just moved, so it is briefly tinted. */
  moved?: boolean
  /** Moves the task one place; given (even as null) only when the move buttons are on. Null leaves an empty slot. */
  onMoveUp?: (() => void) | null
  onMoveDown?: (() => void) | null
  /** The drag handlers, spread onto the row's <li>. */
  dragProps?: DragRowProps
  /** True while a dragged task is over this row. */
  dropTarget?: boolean
  /** Sets the task's priority; when given, the row has a Priority drop-down. */
  onPriority?: (taskId: string, priority: Priority) => void
}

export function TaskRow(props: TaskRowProps): JSX.Element
```

## Rules
- **row**: an `<li>` whose `className` is `task`, plus ` done` when the task is done, plus ` selected` when `selected` is true. Example: `'task done selected'`. Build it as `['task', task.done ? 'done' : '', selected ? 'selected' : ''].filter(Boolean).join(' ')`, so there is never a double space (`'task selected'`, not `'task  selected'`).
- **tick**: first an `<input type="checkbox">` with `checked` equal to `task.done`, `aria-label` set to `'Complete: '` + the title, and `onChange` calling `onToggle(task.id)`. It has an `aria-label` instead of a visible label, because the title next to it is a button.
- **title**: then a `<button type="button" className="title">` showing the title; clicking it calls `onOpen(task.id)`.
- **facts**: then, only when there is at least one fact, a `<span className="meta">` holding the facts in this order, separated by `' · '`: `listName` when it is not null; the due date (there is no `My Day` fact: a task due today already reads `Today` (Planner: My Day shows every task due today, as a filter)) as `formatDue(task.due, today)`, inside a `<span>` whose className is `due`, or `due overdue` when `isOverdue(task.due, today)` is true and the task is not done; the steps as `'1 of 3 steps'` (done steps of all steps) when there are steps; `Repeats` when `task.repeat` is not `'none'`, as `<span className="repeat"><Icon name="repeat" />Repeats</span>` (the icon first, then the word); `Reminder` when `task.remind` is not null; `'Size ' + task.estimate` when the task has an `estimate`; and `taskTokens(task)` (from `estimates.ts`) when that is not empty.
- **custom-repeat** ("Add a custom repeat schedule eg  every x days. Or every mon wed fri"): when `task.repeat` is `'custom'` and `task.repeatRule` is set, the repeat fact reads `repeatText(task.repeatRule)` (from `./dates.ts`), such as `Every 2 weeks on Mon, Sat, Sun`, instead of `Repeats`, after the same icon.
- **move-buttons**: when `onMoveUp` or `onMoveDown` is not undefined (the move buttons are on in settings ("Remove order arrows from steps as they are now sortable")), after the star comes
  `<span className="reorder">` holding, in order, the up slot and the down slot. A slot with a handler is
  `<button type="button" className="move" aria-label={'Move up: ' + task.title} onClick={onMoveUp}><Icon name="chevron-up" /></button>`
  (`'Move down: '` and `chevron-down` for the down slot); a slot that is null is `<span className="move-gap" />`, so the two always line up.
  When both are undefined there is no `.reorder` span. The tick, title and star always work as usual: there is no reordering mode ("Remove the re-order button and just allow ordering at all times by dragging and dropping").
- **drag-row**: `moved` adds ` moved` to the row's className, after ` selected`, and `dropTarget` adds ` drop-target` after that. `dragProps`, when given, is spread onto the `<li>` (`<li className={className} {...dragProps}>`), so the row can be dragged.
- **star**: last a `<button type="button" className="star">` with `aria-pressed` equal to `task.important`, `aria-label` set to `'Important: '` + the title, showing `★` when important and `☆` when not; clicking it calls `onImportant(task.id)`.
- **plan-name** ("Display focus plan on task list in small bottom right of card"): The name of the task's Focus plan shows last in the facts line. Make exactly these 4 edits to the current file and change nothing else in it. The edits that other rules name are already in the file.
  Replace exactly
  ```tsx
  listName: string | null
  ```
  with exactly
  ```tsx
  listName: string | null
  /** The name of the task's Focus plan, shown small at the bottom right; null or left out shows none. */
  planName?: string | null
  ```
  Then replace exactly
  ```tsx
const { task, listName, today,
  ```
  with exactly
  ```tsx
const { task, listName, planName = null, today,
  ```
  Then replace exactly
  ```tsx
      {facts.length > 0 && (
  ```
  with exactly
  ```tsx
      {(facts.length > 0 || planName !== null) && (
  ```
  Then replace exactly
  ```tsx
            </Fragment>
          ))}
        </span>
  ```
  with exactly
  ```tsx
            </Fragment>
          ))}
          {planName !== null && <span className="plan-name">{planName}</span>}
        </span>
  ```

- **row-priority** ("Set priority on list view"): with `onPriority`, the `.meta` part always shows and starts with `<select className="row-priority" aria-label={`Priority: ${title}`}>` with the options No priority (`''`), High, Medium and Low, set to the task's priority; choosing one calls `onPriority(task.id, value)`.
- **layout-facts** ("In list view the fields displayed should match the chosen layout"): with `facts`, the row's meta shows a `<span>` for each, `<label>: <text>`, in their order and joined by ` · `, in place of its usual facts (list, due, steps, repeat, reminder, size and tokens); a due fact has class `due`, and `due overdue` when `overdue`.
## Shape
Build the facts as an array of React nodes, then put `' · '` between them as separate text, never by joining strings
(joining would turn the due-date `<span>` into `[object Object]`):
```tsx
const facts: JSX.Element[] = []
if (listName !== null) facts.push(<span key="list">{listName}</span>)
if (task.due !== null) facts.push(<span key="due" className={overdue ? 'due overdue' : 'due'}>{formatDue(task.due, today)}</span>)
// ... steps the same way
if (task.repeat !== 'none') facts.push(<span key="repeat" className="repeat"><Icon name="repeat" />{task.repeat === 'custom' && task.repeatRule ? repeatText(task.repeatRule) : 'Repeats'}</span>)
// ... Reminder the same way, then the size, then taskTokens(task)
{facts.length > 0 && (
  <span className="meta">
    {facts.map((f, i) => (<Fragment key={i}>{i > 0 && ' · '}{f}</Fragment>))}
  </span>
)}
```
`aria-pressed` takes the boolean itself: `aria-pressed={task.important}`, not a string.

## Out of scope
Editing, dragging (moving is by the buttons), the details panel.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { DragRowProps } from './useDragOrder.ts'
import { formatDue, isOverdue, repeatText } from './dates.ts'
=======
import type { DragRowProps } from './useDragOrder.ts'
import type { RowFact } from './rowFacts.ts'
import { formatDue, isOverdue, repeatText } from './dates.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  onPriority?: (taskId: string, priority: Priority) => void
}
=======
  onPriority?: (taskId: string, priority: Priority) => void
  /** The fields of the list's layout, from `rowFacts`; when given, the row shows these in place of its usual facts. */
  facts?: RowFact[]
}
>>>>>>> REPLACE
<<<<<<< SEARCH
  const { task, listName, planName = null, today, selected, onToggle, onImportant, onOpen, moved, onMoveUp, onMoveDown, dragProps, dropTarget, onPriority } = props
=======
  const { task, listName, planName = null, today, selected, onToggle, onImportant, onOpen, moved, onMoveUp, onMoveDown, dragProps, dropTarget, onPriority, facts: layoutFacts } = props
>>>>>>> REPLACE
<<<<<<< SEARCH
  
  return (
=======
  
  // A list with a task layout shows its fields in place of the usual facts.
  const shown = layoutFacts === undefined ? facts
    : layoutFacts.map((f) => <span key={f.field} className={f.overdue ? 'due overdue' : f.field === 'due' ? 'due' : undefined}>{f.label}: {f.text}</span>)

  return (
>>>>>>> REPLACE
<<<<<<< SEARCH
      {(facts.length > 0 || planName !== null || onPriority !== undefined) && (
=======
      {(shown.length > 0 || planName !== null || onPriority !== undefined) && (
>>>>>>> REPLACE
<<<<<<< SEARCH
          {facts.map((f, i) => (
=======
          {shown.map((f, i) => (
>>>>>>> REPLACE
```
