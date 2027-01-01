import { ShareMark } from '../shared/ShareContext.tsx'
import { Fragment } from 'react'
import type { JSX, ReactNode } from 'react'
import type { DateString, Priority, Task } from './types.ts'
import type { DragRowProps } from './useDragOrder.ts'
import type { RowFact } from './rowFacts.ts'
import { formatDue, isOverdue, repeatText } from './dates.ts'
import { taskTokens } from './estimates.ts'
import { waitingText } from './waiting.ts'
import { Icon } from '../shared/Icon.tsx'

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
  /** The fields of the list's layout, from `rowFacts`; when given, the row shows these in place of its usual facts. */
  facts?: RowFact[]
  /** A button of the page's own at the end of the row, such as Start work. */
  action?: ReactNode
}

const PRIORITIES: [Priority, string][] = [['', 'No priority'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']]

export function TaskRow(props: TaskRowProps): JSX.Element {
  const { task, listName, planName = null, today, selected, onToggle, onImportant, onOpen, moved, onMoveUp, onMoveDown, dragProps, dropTarget, onPriority, facts: layoutFacts } = props
  
  const className = [
    'task',
    task.done ? 'done' : '',
    selected ? 'selected' : '',
    moved ? 'moved' : '',
    dropTarget ? 'drop-target' : '',
  ].filter(Boolean).join(' ')
  
  const overdue = isOverdue(task.due, today)
  
  const facts: JSX.Element[] = []
  if (task.waiting !== undefined) facts.push(<span key="waiting" className="waiting">{waitingText(task)}</span>)
  if (listName !== null) facts.push(<span key="list">{listName}</span>)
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
    let repeatTextValue = 'Repeats'
    if (task.repeat === 'custom' && task.repeatRule) {
      repeatTextValue = repeatText(task.repeatRule)
    }
    facts.push(
      <span key="repeat" className="repeat">
        <Icon name="repeat" />
        {repeatTextValue}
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
  
  // A list with a task layout shows its fields in place of the usual facts.
  const shown = layoutFacts === undefined ? facts
    : layoutFacts.map((f) => <span key={f.field} className={f.overdue ? 'due overdue' : f.field === 'due' ? 'due' : undefined}>{f.label}: {f.text}</span>)

  return (
    <li className={className} {...dragProps}>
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
        {task.title}<ShareMark id={task.id} />
      </button>
      
      {(shown.length > 0 || planName !== null || onPriority !== undefined) && (
        <span className="meta">
          {onPriority !== undefined && (
            <select className="row-priority" aria-label={`Priority: ${task.title}`} value={task.priority}
              onChange={(e) => onPriority(task.id, e.target.value as Priority)}>
              {PRIORITIES.map(([value, label]) => <option key={label} value={value}>{label}</option>)}
            </select>
          )}
          {shown.map((f, i) => (
            <Fragment key={i}>
              {i > 0 && ' · '}
              {f}
            </Fragment>
          ))}
          {planName !== null && <span className="plan-name">{planName}</span>}
        </span>
      )}
      
      {(onMoveUp !== undefined || onMoveDown !== undefined) && (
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
      )}
      
      <button
        type="button"
        className="star"
        aria-pressed={task.important}
        aria-label={`Important: ${task.title}`}
        onClick={() => onImportant(task.id)}
      >
        {task.important ? '★' : '☆'}
      </button>
      {props.action !== undefined && <span className="row-action">{props.action}</span>}
    </li>
  )
}
