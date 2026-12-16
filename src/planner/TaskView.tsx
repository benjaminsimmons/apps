import { useState } from 'react'
import type { JSX, ReactNode } from 'react'
import type { DateString, PlannerList, Repeat, Task } from './types.ts'
import { splitDone } from './views.ts'
import { workTotal } from './estimates.ts'
import { AddTask } from './AddTask.tsx'
import { TaskRow } from './TaskRow.tsx'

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
    onMove
  } = props

  const [reordering, setReordering] = useState(false)
  const [movedId, setMovedId] = useState<string | null>(null)

  const { open, done } = splitDone(tasks)
  
  const listMap = new Map(lists.map(list => [list.id, list.name]))
  
  const row = (task: Task) => {
    const listName = showList ? listMap.get(task.listId) || null : null
    const selected = task.id === selectedId
    
    if (reordering && onMove) {
      const isFirst = open.indexOf(task) === 0
      const isLast = open.indexOf(task) === open.length - 1
      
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
          onMoveUp={isFirst ? null : () => {
            onMove(task.id, 'up')
            setMovedId(task.id)
          }}
          onMoveDown={isLast ? null : () => {
            onMove(task.id, 'down')
            setMovedId(task.id)
          }}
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
      {onMove !== undefined && (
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
