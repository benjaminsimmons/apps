import { useState } from 'react'
import type { JSX, ReactNode } from 'react'
import type { DateString, FocusPlan, ListColour, PlannerList, Priority, Task } from './types.ts'
import type { TaskGroup } from './taskSort.ts'
import type { RowFact } from './rowFacts.ts'
import { splitDone } from './views.ts'
import { workTotal } from './estimates.ts'
import { AddTask } from './AddTask.tsx'
import type { AddNew } from './addWords.ts'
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
  onAdd: AddNew | null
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
  rowFacts?: (task: Task) => RowFact[] | undefined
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
    
    // Without the move buttons the row leaves no empty column for them.
    const canMove = onMove !== undefined && moveButtons === true && !task.done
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
        onMoveUp={!canMove ? undefined : !isFirst ? () => {
          onMove?.(task.id, 'up')
          setMovedId(task.id)
        } : null}
        onMoveDown={!canMove ? undefined : !isLast ? () => {
          onMove?.(task.id, 'down')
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
