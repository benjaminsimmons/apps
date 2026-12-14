import { useMemo } from 'react'
import type { JSX, ReactNode } from 'react'
import type { DateString, PlannerList, Repeat, Task } from './types.ts'
import { splitDone } from './views.ts'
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
  /** Only a list's page passes this; it shows Move up and Move down on each task still to do. */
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
  
  const { open, done } = useMemo(() => splitDone(tasks), [tasks])
  
  const listMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const list of lists) {
      map.set(list.id, list.name)
    }
    return map
  }, [lists])
  
  const row = (task: Task) => {
    const listName = showList ? listMap.get(task.listId) ?? null : null
    const selected = task.id === selectedId
    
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
  
  const rowWithMove = (task: Task, index: number) => {
    const listName = showList ? listMap.get(task.listId) ?? null : null
    const selected = task.id === selectedId
    
    let onMoveUp: (() => void) | null = null
    let onMoveDown: (() => void) | null = null
    
    if (onMove) {
      if (index > 0) {
        onMoveUp = () => onMove(task.id, 'up')
      }
      
      if (index < open.length - 1) {
        onMoveDown = () => onMove(task.id, 'down')
      }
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
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
      />
    )
  }
  
  return (
    <section className="task-view" aria-labelledby="view-title">
      <h1 id="view-title">{title}</h1>
      {tools}
      {subtitle !== '' && <p className="subtitle">{subtitle}</p>}
      {onAdd !== null && <AddTask onAdd={onAdd} />}
      {open.length === 0 && <p className="empty">{emptyText}</p>}
      <ul className="tasks" aria-label="Tasks to do">{open.map(onMove ? rowWithMove : row)}</ul>
      {done.length > 0 && (
        <details className="completed">
          <summary>Completed ({done.length})</summary>
          <ul className="tasks" aria-label="Completed tasks">{done.map(row)}</ul>
        </details>
      )}
    </section>
  )
}
