# planner TaskView.tsx

**File:** `src/planner/TaskView.tsx`
**Tests:** `tests/planner-TaskView.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/planner/estimates.ts`, `src/planner/AddTask.tsx`, `src/planner/TaskRow.tsx`, `src/planner/useDragOrder.ts`, `src/planner/taskSort.ts`, `src/planner/rowFacts.ts`

## Purpose
The main area of a task screen (My Day, Important, Planned or one list): a heading, the "Add a task" box,
the tasks still to do, and the completed tasks folded away underneath.

## Interface
```ts
import type { JSX, ReactNode } from 'react'
import type { DateString, FocusPlan, PlannerList, Repeat, Task } from './types.ts'
import type { TaskGroup } from './taskSort.ts'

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
  /** Only a list's page passes this; with `moveButtons` it adds the Move up and Move down buttons. */
  onMove?: (taskId: string, direction: 'up' | 'down') => void
  /** True when the move buttons are on in settings. */
  moveButtons?: boolean
  /** Saves a new order for the open tasks after a drag; given with onMove on a list page. */
  onOrder?: (ids: string[]) => void
  /** The Focus plans; when given, each row names the open plan its task is in. */
  plans?: FocusPlan[]
  /** The open tasks under headings; when given, they show in place of the one list. */
  groups?: TaskGroup[]
  /** Sets a task's priority from its row; when given, every row has a Priority drop-down. */
  onPriority?: (taskId: string, priority: Priority) => void
}

export function TaskView(props: TaskViewProps): JSX.Element
```

## Rules
- **heading**: a `<section className="task-view" aria-labelledby="view-title">` starting with `<h1 id="view-title">` showing `title`, then `tools` when given, then a `<p className="subtitle">` with `subtitle` only when it is not empty.
- **totals**: then, when `workTotal` (from `estimates.ts`) of the tasks not done is not empty, a `<p className="totals">` reading `'Open work: ' + workTotal(open tasks)`. Example: `Open work: 2 H · 1 L · 350k tokens`.
- **add**: then `<AddTask onAdd={onAdd} />` only when `onAdd` is not null. The title and the repeat chosen in the add box both reach `onAdd`.
- **open-tasks**: the tasks not done (from `splitDone(tasks)`) in a `<ul className="tasks" aria-label="Tasks to do">` of `TaskRow`s. When there are none, a `<p className="empty">` with `emptyText` comes before the list.
- **row-props**: each `TaskRow` gets `key={task.id}`, the task, `today`, `selected` true when the task's id is `selectedId`, the three handlers, and `listName`: the name of the list in `lists` with the task's `listId` when `showList` is true, otherwise null.
- **no-reorder-mode**: there is no Reorder button and no reordering mode: the add box and the completed tasks always show ("Remove the re-order button and just allow ordering at all times by dragging and dropping").
- **move-buttons**: when `moveButtons` is true and `onMove` is given ("Remove order arrows from steps as they are now sortable"), each open row gets `moved` when its id is `movedId`, `onMoveUp` (calling `onMove(task.id, 'up')` and setting
  `movedId` to it, or null on the first row) and `onMoveDown` likewise (null on the last row). Otherwise rows get none of these three.
- **drag**: the view always calls `const drag = useDragOrder(open.map((t) => t.id), (ids) => { onOrder?.(ids) }, 'task')` (a hook, so never
  inside a condition). When `onOrder` is given, each open row always gets `dragProps={drag.rowProps(task.id)}` and
  `dropTarget={drag.over === task.id && drag.dragging !== task.id}`, so a task can be dragged onto another to take its place at any time. Without `onOrder`, rows get neither.
- **completed**: when there are done tasks, a `<details className="completed">` follows, with `<summary>` reading `'Completed (' + count + ')'` and a `<ul className="tasks" aria-label="Completed tasks">` of their `TaskRow`s, latest completed first.
- **plans-and-groups** ("Allow planned to be grouped by list or focus plan and sorted by date"): Each row names the open Focus plan its task is in, and the open tasks can show under headings. Make exactly these 5 edits to the current file and change nothing else in it. The edits that other rules name are already in the file.
  Replace exactly
  ```tsx
import type { DateString, PlannerList, Repeat, Task } from './types.ts'
  ```
  with exactly
  ```tsx
import type { DateString, FocusPlan, PlannerList, Repeat, Task } from './types.ts'
import type { TaskGroup } from './taskSort.ts'
  ```
  Then replace exactly
  ```tsx
  onOrder?: (ids: string[]) => void
}
  ```
  with exactly
  ```tsx
  onOrder?: (ids: string[]) => void
  /** The Focus plans; when given, each row names the open plan its task is in. */
  plans?: FocusPlan[]
  /** The open tasks under headings; when given, they show in place of the one list. */
  groups?: TaskGroup[]
}
  ```
  Then replace exactly
  ```tsx
    onOrder
  } = props
  ```
  with exactly
  ```tsx
    onOrder,
    plans = [],
    groups
  } = props
  ```
  Then replace exactly
  ```tsx
        listName={listName}
  ```
  with exactly
  ```tsx
        listName={listName}
        planName={plans.find((p) => p.id === task.focusId && !p.finished && !p.deleted)?.name ?? null}
  ```
  Then replace exactly
  ```tsx
      <ul className="tasks" aria-label="Tasks to do">{open.map(row)}</ul>
  ```
  with exactly
  ```tsx
      {groups === undefined ? (
        <ul className="tasks" aria-label="Tasks to do">{open.map(row)}</ul>
      ) : groups.map((g) => (
        <section key={g.id} className="task-group" aria-labelledby={'task-group-' + g.id}>
          <h2 id={'task-group-' + g.id}>{g.name}</h2>
          <ul className="tasks" aria-labelledby={'task-group-' + g.id}>{g.tasks.map(row)}</ul>
        </section>
      ))}
  ```

- **row-priority** ("Set priority on list view"): `onPriority`, when given, goes to every `TaskRow`.
- **colour** ("Planner: a colour theme for each list"): the optional `colour` is set on the `section.task-view` as `data-colour`, and left off when it is null or missing.
- **drag-tasks** ("Have a sprint planning mode"): with the optional `dragTasks` true, rows get the drag props even without `onOrder`, so they can be dragged onto a plan or list in the menu; a row shows as a drop target only when `onOrder` is given.
- **grid** ("Grid view should be available on all lists"): the optional `grid` is shown in place of the open tasks (the one list or the groups) when there are open tasks; the empty text and the Completed section stay as they are.
- **row-facts** ("In list view the fields displayed should match the chosen layout"): the optional `rowFacts(task)` is passed to each row as `facts`; left out, rows show their usual facts.
## Shape
The drag props on each open row are conditional, exactly so:
```tsx
const canDrag = onOrder !== undefined
// on each open TaskRow:
dragProps={canDrag ? drag.rowProps(task.id) : undefined}
dropTarget={canDrag && drag.over === task.id && drag.dragging !== task.id}
```
`movedId` is `useState<string | null>(null)`, and there is no other state.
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
The details panel; sorting and grouping the tasks (`taskSort.ts` does both).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState } from 'react'
import type { JSX, ReactNode } from 'react'
import type { DateString, FocusPlan, ListColour, PlannerList, Priority, Repeat, Task } from './types.ts'
import type { TaskGroup } from './taskSort.ts'
import type { RowFact } from './rowFacts.ts'
import { splitDone } from './views.ts'
import { workTotal } from './estimates.ts'
import { AddTask } from './AddTask.tsx'
import { TaskRow } from './TaskRow.tsx'
import { useDragOrder } from './useDragOrder.ts'

export interface TaskViewProps {
  title: string
  /** The list's colour, set on the page as `data-colour` for the stylesheet; none when left out or null. */
  colour?: ListColour | null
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
  /** Only a list's page passes this; with `moveButtons` it adds the Move up and Move down buttons. */
  onMove?: (taskId: string, direction: 'up' | 'down') => void
  /** True when the move buttons are on in settings. */
  moveButtons?: boolean
  /** Saves a new order for the open tasks after a drag; given with onMove on a list page. */
  onOrder?: (ids: string[]) => void
  /** The Focus plans; when given, each row names the open plan its task is in. */
  plans?: FocusPlan[]
  /** The open tasks under headings; when given, they show in place of the one list. */
  groups?: TaskGroup[]
  /** Sets a task's priority from its row; when given, every row has a Priority drop-down. */
  onPriority?: (taskId: string, priority: Priority) => void
  /** Lets rows be dragged out, onto a plan or list in the menu, where they cannot be reordered (search results, My Day). */
  dragTasks?: boolean
  /** Shown in place of the open tasks, such as a list's grid; the completed tasks still fold away below it. */
  grid?: ReactNode
  /** The fields each row shows, from the list's layout; each row shows its usual facts when left out. */
  rowFacts?: (task: Task) => RowFact[]
}

export function TaskView(props: TaskViewProps): JSX.Element {
  const {
    title,
    subtitle,
    tasks,
    lists,
    showList,
    today,
    selectedId,
    emptyText,
    onAdd,
    onToggle,
    onImportant,
    onOpen,
    tools,
    onMove,
    moveButtons = false,
    onOrder,
    plans = [],
    groups,
    onPriority,
    grid,
    rowFacts
  } = props

  const [movedId, setMovedId] = useState<string | null>(null)

  const { open, done } = splitDone(tasks)
  
  const listMap = new Map(lists.map(list => [list.id, list.name]))
  
  // Always call useDragOrder to satisfy React rules
  const drag = useDragOrder(
    open.map((t) => t.id), 
    (ids) => { 
      onOrder?.(ids)
    }, 
    'task'
  )
  
  const row = (task: Task) => {
    const listName = showList ? listMap.get(task.listId) || null : null
    const selected = task.id === selectedId
    
    const isFirst = open.indexOf(task) === 0
    const isLast = open.indexOf(task) === open.length - 1
    
    // Determine if we can drag (need onOrder to be defined)
    const canDrag = onOrder !== undefined || props.dragTasks === true
    
    return (
      <TaskRow
        key={task.id}
        task={task}
        listName={listName}
        planName={plans.find((p) => p.id === task.focusId && !p.finished && !p.deleted)?.name ?? null}
        today={today}
        selected={selected}
        onToggle={onToggle}
        onImportant={onImportant}
        onOpen={onOpen}
        moved={task.id === movedId}
        onMoveUp={onMove !== undefined && moveButtons && !isFirst ? () => {
          onMove!(task.id, 'up')
          setMovedId(task.id)
        } : null}
        onMoveDown={onMove !== undefined && moveButtons && !isLast ? () => {
          onMove!(task.id, 'down')
          setMovedId(task.id)
        } : null}
        dragProps={canDrag ? drag.rowProps(task.id) : undefined}
        dropTarget={onOrder !== undefined && drag.over === task.id && drag.dragging !== task.id}
        onPriority={onPriority}
        facts={rowFacts?.(task)}
      />
    )
  }

  const work = workTotal(open)
  
  return (
    <section className="task-view" aria-labelledby="view-title" data-colour={props.colour ?? undefined}>
      <h1 id="view-title">{title}</h1>
      {tools}
      {subtitle !== '' && <p className="subtitle">{subtitle}</p>}
      
      {work && (
        <p className="totals">Open work: {work}</p>
      )}
      
      {onAdd !== null && <AddTask onAdd={onAdd} />}
      
      {open.length === 0 && <p className="empty">{emptyText}</p>}
      {grid !== undefined ? (open.length > 0 && grid) : groups === undefined ? (
        <ul className="tasks" aria-label="Tasks to do">{open.map(row)}</ul>
      ) : groups.map((g) => (
        <section key={g.id} className="task-group" aria-labelledby={'task-group-' + g.id}>
          <h2 id={'task-group-' + g.id}>{g.name}</h2>
          <ul className="tasks" aria-labelledby={'task-group-' + g.id}>{g.tasks.map(row)}</ul>
        </section>
      ))}
      
      {done.length > 0 && (
        <details className="completed">
          <summary>Completed ({done.length})</summary>
          <ul className="tasks" aria-label="Completed tasks">{done.map(row)}</ul>
        </details>
      )}
    </section>
  )
}
```
