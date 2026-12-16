# planner TaskView.tsx

**File:** `src/planner/TaskView.tsx`
**Tests:** `tests/planner-TaskView.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/planner/estimates.ts`, `src/planner/AddTask.tsx`, `src/planner/TaskRow.tsx`, `src/planner/useDragOrder.ts`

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
  /** Only a list's page passes this; it adds the Reorder button. */
  onMove?: (taskId: string, direction: 'up' | 'down') => void
  /** Saves a new order for the open tasks after a drag; given with onMove on a list page. */
  onOrder?: (ids: string[]) => void
}

export function TaskView(props: TaskViewProps): JSX.Element
```

## Rules
- **heading**: a `<section className="task-view" aria-labelledby="view-title">` starting with `<h1 id="view-title">` showing `title`, then `tools` when given, then a `<p className="subtitle">` with `subtitle` only when it is not empty.
- **totals**: then, when `workTotal` (from `estimates.ts`) of the tasks not done is not empty, a `<p className="totals">` reading `'Open work: ' + workTotal(open tasks)`. Example: `Open work: 2 H · 1 L · 350k tokens`.
- **add**: then `<AddTask onAdd={onAdd} />` only when `onAdd` is not null. The title and the repeat chosen in the add box both reach `onAdd`.
- **open-tasks**: the tasks not done (from `splitDone(tasks)`) in a `<ul className="tasks" aria-label="Tasks to do">` of `TaskRow`s. When there are none, a `<p className="empty">` with `emptyText` comes before the list.
- **row-props**: each `TaskRow` gets `key={task.id}`, the task, `today`, `selected` true when the task's id is `selectedId`, the three handlers, and `listName`: the name of the list in `lists` with the task's `listId` when `showList` is true, otherwise null.
- **reorder**: when `onMove` or `onOrder` is given, a `<button type="button" className="reorder-toggle" aria-pressed={reordering}>` follows `tools`, reading `Reorder`,
  or `Done` while reordering; it flips `reordering` (state, starting false; never saved) and clears `movedId` (#327 (Planner: reorder tasks by hand and keep the order)).
  While reordering, each open row gets `reordering`, `moved` when its id is `movedId`, `onMoveUp` (calling `onMove(task.id, 'up')` and setting
  `movedId` to it) except the first row, and `onMoveDown` likewise except the last; the add box and the completed tasks are not shown.
  Otherwise rows get none of these. Pages without `onMove` have no Reorder button.
- **drag**: the view always calls `const drag = useDragOrder(open.map((t) => t.id), (ids) => { onOrder?.(ids) }, 'task')` (a hook, so never
  inside a condition). While reordering and when `onOrder` is given, each open row also gets `dragProps={drag.rowProps(task.id)}` and
  `dropTarget={drag.over === task.id && drag.dragging !== task.id}`, so a task can be dragged onto another to take its place; the arrows stay
  (#341 (Planner: drag tasks into order, keeping the arrows)). Without `onOrder`, or when not reordering, rows get neither. With `onOrder` but no `onMove` (the Important page (#343 (Planner: drag starred tasks into their own order in Important))) the Reorder button shows and rows can be dragged, but have no arrows.
- **completed**: when there are done tasks, a `<details className="completed">` follows, with `<summary>` reading `'Completed (' + count + ')'` and a `<ul className="tasks" aria-label="Completed tasks">` of their `TaskRow`s, latest completed first.

## Shape
The drag props on each open row are conditional, exactly so:
```tsx
const canDrag = reordering && onOrder !== undefined
// on each open TaskRow:
dragProps={canDrag ? drag.rowProps(task.id) : undefined}
dropTarget={canDrag && drag.over === task.id && drag.dragging !== task.id}
```
`reordering` and `movedId` are `useState(false)` and `useState<string | null>(null)`.
```tsx
<section className="task-view" aria-labelledby="view-title">
  <h1 id="view-title">{title}</h1>
  {tools}
  {(onMove !== undefined || onOrder !== undefined) && (
    <button type="button" className="reorder-toggle" aria-pressed={reordering}
      onClick={() => { setReordering(!reordering); setMovedId(null) }}>{reordering ? 'Done' : 'Reorder'}</button>
  )}
  {subtitle !== '' && <p className="subtitle">{subtitle}</p>}
  {onAdd !== null && !reordering && <AddTask onAdd={onAdd} />}
  {open.length === 0 && <p className="empty">{emptyText}</p>}
  <ul className="tasks" aria-label="Tasks to do">{open.map(row)}</ul>
  {done.length > 0 && !reordering && (
    <details className="completed">
      <summary>Completed ({done.length})</summary>
      <ul className="tasks" aria-label="Completed tasks">{done.map(row)}</ul>
    </details>
  )}
</section>
```

## Out of scope
The details panel, sorting options.
