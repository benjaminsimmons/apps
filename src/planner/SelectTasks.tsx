import { useState, type JSX, type ReactNode } from 'react'
import type { DateString, FocusPlan, PlannerList, Priority, Task, Waiting } from './types.ts'
import type { TaskChanges } from './tasks.ts'
import { WAITING } from './waiting.ts'

/** What the selecting page can do to the ticked tasks; Advanced search passes the same. */
export interface SelectActions {
  /** Every live list; the ones that are not this page's list can be moved to. */
  lists: PlannerList[]
  /** Today, for Add to My Day. */
  today?: DateString
  /** The open Focus plans, when the planning extras are on; Set priority and Add to plan show only then. */
  plans?: FocusPlan[]
  onComplete: (ids: string[]) => boolean
  onMove: (ids: string[], listId: string) => boolean
  onDelete: (ids: string[]) => boolean
  /** Makes one change to every ticked task; Add to My Day, Set priority, Add to plan and Set waiting show only when this is given. */
  onChange?: (ids: string[], changes: TaskChanges) => boolean
}

export interface SelectTasksProps extends SelectActions {
  /** The list whose tasks are being selected; left out for tasks from several lists. */
  list?: PlannerList
  /** The heading when there is no list. */
  title?: string
  /** The tasks to choose from, in the order shown. */
  tasks: Task[]
  /** Shown above the tasks, such as the list's filters. */
  children?: ReactNode
  /** Goes back to the page the selecting started from. */
  onDone: () => void
}

const count = (n: number) => (n === 1 ? '1 task' : `${n} tasks`)
const PRIORITIES: [Priority, string][] = [['high', 'High'], ['medium', 'Medium'], ['low', 'Low'], ['', 'No priority']]

export function SelectTasks(props: SelectTasksProps): JSX.Element {
  const [ticked, setTicked] = useState<string[]>([])
  const [target, setTarget] = useState('')
  const [priority, setPriority] = useState<Priority | null>(null)
  const [plan, setPlan] = useState('')
  const [waiting, setWaiting] = useState<Waiting | 'none' | ''>('')
  const [confirming, setConfirming] = useState(false)
  const ids = props.tasks.filter((t) => ticked.includes(t.id)).map((t) => t.id)
  const others = props.lists.filter((l) => l.id !== props.list?.id)
  const none = ids.length === 0
  const tick = (next: string[]) => { setTicked(next); setConfirming(false) }
  const finish = (worked: boolean) => { if (worked) props.onDone() }
  const change = (changes: TaskChanges) => finish(props.onChange?.(ids, changes) ?? false)

  return (
    <section className="task-view" aria-labelledby="view-title">
      <h1 id="view-title">{props.list?.name ?? props.title}</h1>
      {props.children}
      <div className="select-tools">
        <button type="button" className="secondary" onClick={() => tick(props.tasks.map((t) => t.id))}>Select all</button>
        <button type="button" className="secondary" onClick={() => tick([])}>Select none</button>
        <button type="button" className="secondary" onClick={props.onDone}>Cancel</button>
      </div>
      {props.tasks.length === 0 && <p className="empty">No tasks to select.</p>}
      <ul className="tasks" aria-label="Tasks to select">
        {props.tasks.map((t) => (
          <li key={t.id} className="pick-row">
            <label>
              <input type="checkbox" checked={ticked.includes(t.id)}
                onChange={(e) => tick(e.target.checked ? [...ticked, t.id] : ticked.filter((id) => id !== t.id))} />
              {t.title}
            </label>
          </li>
        ))}
      </ul>
      <div className="select-actions">
        <p role="status">{count(ids.length)} selected</p>
        {confirming ? (
          <>
            <p>Delete {count(ids.length)}? This cannot be undone.</p>
            <button type="button" className="danger" onClick={() => finish(props.onDelete(ids))}>Yes, delete {count(ids.length)}</button>
            <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep them</button>
          </>
        ) : (
          <>
            <button type="button" disabled={none} onClick={() => finish(props.onComplete(ids))}>Complete</button>
            {props.onChange !== undefined && props.today !== undefined && (
              <button type="button" className="secondary" disabled={none} onClick={() => change({ due: props.today })}>Add to My Day</button>
            )}
            {props.onChange !== undefined && props.plans !== undefined && (
              <span className="select-move">
                <select aria-label="Priority" value={priority ?? 'choose'} onChange={(e) => setPriority(e.target.value === 'choose' ? null : e.target.value as Priority)}>
                  <option value="choose">Choose a priority</option>
                  {PRIORITIES.map(([value, label]) => <option key={label} value={value}>{label}</option>)}
                </select>
                <button type="button" className="secondary" disabled={none || priority === null} onClick={() => change({ priority: priority ?? '' })}>Set priority</button>
              </span>
            )}
            {props.onChange !== undefined && props.plans !== undefined && props.plans.length > 0 && (
              <span className="select-move">
                <select aria-label="Focus plan" value={plan} onChange={(e) => setPlan(e.target.value)}>
                  <option value="">Choose a Focus plan</option>
                  {props.plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <button type="button" className="secondary" disabled={none || plan === ''} onClick={() => change({ focusId: plan })}>Add to plan</button>
              </span>
            )}
            {props.onChange !== undefined && (
              <span className="select-move">
                <select aria-label="Waiting for you" value={waiting} onChange={(e) => setWaiting(e.target.value as Waiting | 'none' | '')}>
                  <option value="">Choose what waits</option>
                  {WAITING.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  <option value="none">Nothing</option>
                </select>
                <button type="button" className="secondary" disabled={none || waiting === ''} onClick={() => change({ waiting: waiting === 'none' || waiting === '' ? null : waiting })}>Set waiting</button>
              </span>
            )}
            {others.length > 0 && (
              <span className="select-move">
                <select aria-label="Move to" value={target} onChange={(e) => setTarget(e.target.value)}>
                  <option value="">Move to a list</option>
                  {others.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
                <button type="button" className="secondary" disabled={none || target === ''} onClick={() => finish(props.onMove(ids, target))}>Move</button>
              </span>
            )}
            <button type="button" className="danger" disabled={none} onClick={() => setConfirming(true)}>Delete</button>
          </>
        )}
      </div>
    </section>
  )
}
