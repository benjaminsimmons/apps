import { useState } from 'react'
import type { JSX, ReactNode } from 'react'
import type { DateString, PlannerList, Repeat, Task } from './types.ts'
import { splitDone } from './views.ts'
import { workTotal } from './estimates.ts'
import { AddTask } from './AddTask.tsx'
import { TaskRow } from './TaskRow.tsx'
import { useDragOrder } from './useDragOrder.ts'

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
    onOrder
  } = props

  const [reordering, setReordering] = useState(false)
  const [movedId, setMovedId] = useState<string | null>(null)

  const { open, done } = splitDone(tasks)
  
  const listMap = new Map(lists.map(list => [list.id, list.name]))
  
  // Always call useDragOrder to satisfy React rules, but only use it when needed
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
    
    if (reordering) {
      const isFirst = open.indexOf(task) === 0
      const isLast = open.indexOf(task) === open.length - 1
      
      // Determine if we can drag (need onOrder to be defined)
      const canDrag = onOrder !== undefined
      
      return (
        <TaskRow
          key={task.id}
          task={task}
          listName={listName}
          today={today}
          selected={selected}
          onToggle={onToggle}
          onImportant={onImportant}
          onOpen={onOpen}
          reordering={true}
          moved={task.id === movedId}
          onMoveUp={onMove !== undefined && !isFirst ? () => {
            onMove!(task.id, 'up')
            setMovedId(task.id)
          } : null}
          onMoveDown={onMove !== undefined && !isLast ? () => {
            onMove!(task.id, 'down')
            setMovedId(task.id)
          } : null}
          dragProps={canDrag ? drag.rowProps(task.id) : undefined}
          dropTarget={canDrag && drag.over === task.id && drag.dragging !== task.id}
        />
      )
    }
    
    return (
      <TaskRow
        key={task.id}
        task={task}
        listName={listName}
        today={today}
        selected={selected}
        onToggle={onToggle}
        onImportant={onImportant}
        onOpen={onOpen}
      />
    )
  }

  const work = workTotal(open)
  
  return (
    <section className="task-view" aria-labelledby="view-title">
      <h1 id="view-title">{title}</h1>
      {tools}
      {(onMove !== undefined || onOrder !== undefined) && (
        <button 
          type="button" 
          className="reorder-toggle" 
          aria-pressed={reordering}
          onClick={() => { setReordering(!reordering); setMovedId(null) }}
        >
          {reordering ? 'Done' : 'Reorder'}
        </button>
      )}
      {subtitle !== '' && <p className="subtitle">{subtitle}</p>}
      
      {onAdd !== null && !reordering && <AddTask onAdd={onAdd} />}
      
      {work && (
        <p className="totals">Open work: {work}</p>
      )}
      
      {open.length === 0 && <p className="empty">{emptyText}</p>}
      <ul className="tasks" aria-label="Tasks to do">{open.map(row)}</ul>
      
      {done.length > 0 && !reordering && (
        <details className="completed">
          <summary>Completed ({done.length})</summary>
          <ul className="tasks" aria-label="Completed tasks">{done.map(row)}</ul>
        </details>
      )}
    </section>
  )
}
