import { Fragment } from 'react'
import type { JSX } from 'react'
import type { DateString, Task } from './types.ts'
import type { DragRowProps } from './useDragOrder.ts'
import { formatDue, isOverdue } from './dates.ts'
import { taskTokens } from './estimates.ts'
import { Icon } from '../shared/Icon.tsx'

export interface TaskRowProps {
  task: Task
  listName: string | null
  today: DateString
  selected: boolean
  onToggle: (taskId: string) => void
  onImportant: (taskId: string) => void
  onOpen: (taskId: string) => void
  /** True while the list is being put in order: the star gives way to the move buttons. */
  reordering?: boolean
  /** True for the task just moved, so it is briefly tinted. */
  moved?: boolean
  /** Moves the task one place; null or left out leaves an empty slot. */
  onMoveUp?: (() => void) | null
  onMoveDown?: (() => void) | null
  /** While reordering, the drag handlers, spread onto the row's <li>. */
  dragProps?: DragRowProps
  /** True while a dragged task is over this row. */
  dropTarget?: boolean
}

export function TaskRow(props: TaskRowProps): JSX.Element {
  const { task, listName, today, selected, onToggle, onImportant, onOpen, reordering, moved, onMoveUp, onMoveDown, dragProps, dropTarget } = props
  
  const className = [
    'task',
    task.done ? 'done' : '',
    selected ? 'selected' : '',
    moved ? 'moved' : '',
    dropTarget ? 'drop-target' : '',
  ].filter(Boolean).join(' ')
  
  const overdue = isOverdue(task.due, today)
  
  const facts: JSX.Element[] = []
  if (listName !== null) facts.push(<span key="list">{listName}</span>)
  if (task.myDay === today) facts.push(<span key="myday">My Day</span>)
  if (task.due !== null) facts.push(
    <span 
      key="due" 
      className={overdue && !task.done ? 'due overdue' : 'due'}
    >
      {formatDue(task.due, today)}
    </span>
  )
  
  if (task.steps.length > 0) {
    const done = task.steps.filter(s => s.done).length
    const total = task.steps.length
    facts.push(<span key="steps">{done} of {total} steps</span>)
  }
  
  if (task.repeat !== 'none') {
    facts.push(
      <span key="repeat" className="repeat">
        <Icon name="repeat" />
        Repeats
      </span>
    )
  }
  
  if (task.remind !== null) {
    facts.push(<span key="reminder">Reminder</span>)
  }
  
  if (task.estimate !== undefined) {
    facts.push(<span key="size">Size {task.estimate}</span>)
  }
  
  const tokens = taskTokens(task)
  if (tokens) {
    facts.push(<span key="tokens">{tokens}</span>)
  }
  
  return (
    <li className={className} {...dragProps}>
      {reordering ? (
        <>
          <input
            type="checkbox"
            checked={task.done}
            disabled
            aria-label={`Complete: ${task.title}`}
            onChange={() => {}}
          />
          <button
            type="button"
            className="title"
            disabled
            onClick={() => {}}
          >
            {task.title}
          </button>
          <span className="reorder">
            {onMoveUp ? (
              <button
                type="button"
                className="move"
                aria-label={`Move up: ${task.title}`}
                onClick={onMoveUp}
              >
                <Icon name="chevron-up" />
              </button>
            ) : (
              <span className="move-gap" />
            )}
            {onMoveDown ? (
              <button
                type="button"
                className="move"
                aria-label={`Move down: ${task.title}`}
                onClick={onMoveDown}
              >
                <Icon name="chevron-down" />
              </button>
            ) : (
              <span className="move-gap" />
            )}
          </span>
        </>
      ) : (
        <>
          <input
            type="checkbox"
            checked={task.done}
            aria-label={`Complete: ${task.title}`}
            onChange={() => onToggle(task.id)}
          />
          <button
            type="button"
            className="title"
            onClick={() => onOpen(task.id)}
          >
            {task.title}
          </button>
        </>
      )}
      
      {facts.length > 0 && (
        <span className="meta">
          {facts.map((f, i) => (
            <Fragment key={i}>
              {i > 0 && ' · '}
              {f}
            </Fragment>
          ))}
        </span>
      )}
      
      {!reordering && (
        <button
          type="button"
          className="star"
          aria-pressed={task.important}
          aria-label={`Important: ${task.title}`}
          onClick={() => onImportant(task.id)}
        >
          {task.important ? '★' : '☆'}
        </button>
      )}
    </li>
  )
}
