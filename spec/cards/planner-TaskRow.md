# planner TaskRow.tsx

**File:** `src/planner/TaskRow.tsx`
**Tests:** `tests/planner-TaskRow.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/dates.ts`

## Purpose
One task in a list: a round tick box, the title (which opens the task's details), a line of small facts, and a star for Important.

## Interface
```ts
import type { JSX } from 'react'
import type { DateString, Task } from './types.ts'

export interface TaskRowProps {
  task: Task
  listName: string | null
  today: DateString
  selected: boolean
  onToggle: (taskId: string) => void
  onImportant: (taskId: string) => void
  onOpen: (taskId: string) => void
}

export function TaskRow(props: TaskRowProps): JSX.Element
```

## Rules
- **row**: an `<li>` whose `className` is `task`, plus ` done` when the task is done, plus ` selected` when `selected` is true. Example: `'task done selected'`.
- **tick**: first an `<input type="checkbox">` with `checked` equal to `task.done`, `aria-label` set to `'Complete: '` + the title, and `onChange` calling `onToggle(task.id)`. It has an `aria-label` instead of a visible label, because the title next to it is a button.
- **title**: then a `<button type="button" className="title">` showing the title; clicking it calls `onOpen(task.id)`.
- **facts**: then, only when there is at least one fact, a `<span className="meta">` holding the facts in this order, separated by `' · '`: `listName` when it is not null; `My Day` when `task.myDay` equals `today`; the due date as `formatDue(task.due, today)`, inside a `<span>` whose className is `due`, or `due overdue` when `isOverdue(task.due, today)` is true and the task is not done; the steps as `'1 of 3 steps'` (done steps of all steps) when there are steps; `Repeats` when `task.repeat` is not `'none'`; `Reminder` when `task.remind` is not null.
- **star**: last a `<button type="button" className="star">` with `aria-pressed` equal to `task.important`, `aria-label` set to `'Important: '` + the title, showing `★` when important and `☆` when not; clicking it calls `onImportant(task.id)`.

## Out of scope
Editing, dragging, the details panel.
