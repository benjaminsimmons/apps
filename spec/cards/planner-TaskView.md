# planner TaskView.tsx

**File:** `src/planner/TaskView.tsx`
**Tests:** `tests/planner-TaskView.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/planner/AddTask.tsx`, `src/planner/TaskRow.tsx`

## Purpose
The main area of a task screen (My Day, Important, Planned or one list): a heading, the "Add a task" box,
the tasks still to do, and the completed tasks folded away underneath.

## Interface
```ts
import type { JSX, ReactNode } from 'react'
import type { DateString, PlannerList, Repeat, Task } from './types.ts'

export interface TaskViewProps {
  title: string
  subtitle: string
  tasks: Task[]
  lists: PlannerList[]
  showList: boolean
  today: DateString
  selectedId: string | null
  emptyText: string
  onAdd: ((title: string, repeat: Repeat) => boolean) | null
  onToggle: (taskId: string) => void
  onImportant: (taskId: string) => void
  onOpen: (taskId: string) => void
  tools?: ReactNode
  /** Only a list's page passes this; it shows Move up and Move down on each task still to do. */
  onMove?: (taskId: string, direction: 'up' | 'down') => void
}

export function TaskView(props: TaskViewProps): JSX.Element
```

## Rules
- **heading**: a `<section className="task-view" aria-labelledby="view-title">` starting with `<h1 id="view-title">` showing `title`, then `tools` when given, then a `<p className="subtitle">` with `subtitle` only when it is not empty.
- **add**: then `<AddTask onAdd={onAdd} />` only when `onAdd` is not null. The title and the repeat chosen in the add box both reach `onAdd`.
- **open-tasks**: the tasks not done (from `splitDone(tasks)`) in a `<ul className="tasks" aria-label="Tasks to do">` of `TaskRow`s. When there are none, a `<p className="empty">` with `emptyText` comes before the list.
- **row-props**: each `TaskRow` gets `key={task.id}`, the task, `today`, `selected` true when the task's id is `selectedId`, the three handlers, and `listName`: the name of the list in `lists` with the task's `listId` when `showList` is true, otherwise null.
- **move**: when `onMove` is given, each open row gets `onMoveUp` (calling `onMove(task.id, 'up')`) except the first, and `onMoveDown` (calling `onMove(task.id, 'down')`) except the last; the others get null. Completed rows and pages without `onMove` get neither (#327 (Planner: reorder tasks by hand and keep the order)).
- **completed**: when there are done tasks, a `<details className="completed">` follows, with `<summary>` reading `'Completed (' + count + ')'` and a `<ul className="tasks" aria-label="Completed tasks">` of their `TaskRow`s, latest completed first.

## Shape
```tsx
<section className="task-view" aria-labelledby="view-title">
  <h1 id="view-title">{title}</h1>
  {tools}
  {subtitle !== '' && <p className="subtitle">{subtitle}</p>}
  {onAdd !== null && <AddTask onAdd={onAdd} />}
  {open.length === 0 && <p className="empty">{emptyText}</p>}
  <ul className="tasks" aria-label="Tasks to do">{open.map(row)}</ul>
  {done.length > 0 && (
    <details className="completed">
      <summary>Completed ({done.length})</summary>
      <ul className="tasks" aria-label="Completed tasks">{done.map(row)}</ul>
    </details>
  )}
</section>
```

## Out of scope
The details panel, sorting options.
