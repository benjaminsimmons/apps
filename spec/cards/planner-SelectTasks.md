# planner SelectTasks.tsx

**File:** `src/planner/SelectTasks.tsx`
**Tests:** `tests/planner-SelectTasks.test.tsx`
**Depends on:** `src/planner/types.ts`

## Purpose
The page for ticking several tasks of a list and changing them together ("Planner: select several tasks in a list to complete, move or delete together").

## Interface
```ts
export interface SelectTasksProps {
  /** The list whose tasks are being selected. */
  list: PlannerList
  /** The list's open tasks, in the order the list shows them. */
  tasks: Task[]
  /** Every live list; the ones that are not this one can be moved to. */
  lists: PlannerList[]
  onComplete: (ids: string[]) => boolean
  onMove: (ids: string[], listId: string) => boolean
  onDelete: (ids: string[]) => boolean
  /** Goes back to the list's page. */
  onDone: () => void
}

export function SelectTasks(props: SelectTasksProps): JSX.Element
```

## Rules
- **ticks**: a tick box per task, Select all, Select none and Cancel; the count of ticked tasks is a `role="status"`.
- **acts**: Complete, Move (once a list is chosen) and Delete act on the ticked tasks, in the order shown, and go back to the list only when the change worked. They are disabled with nothing ticked.
- **delete-asks**: Delete asks first, naming how many tasks.

## Shape
The whole file, exactly:
```tsx
import { useState, type JSX } from 'react'
import type { PlannerList, Task } from './types.ts'

export interface SelectTasksProps {
  /** The list whose tasks are being selected. */
  list: PlannerList
  /** The list's open tasks, in the order the list shows them. */
  tasks: Task[]
  /** Every live list; the ones that are not this one can be moved to. */
  lists: PlannerList[]
  onComplete: (ids: string[]) => boolean
  onMove: (ids: string[], listId: string) => boolean
  onDelete: (ids: string[]) => boolean
  /** Goes back to the list's page. */
  onDone: () => void
}

const count = (n: number) => (n === 1 ? '1 task' : `${n} tasks`)

export function SelectTasks(props: SelectTasksProps): JSX.Element {
  const [ticked, setTicked] = useState<string[]>([])
  const [target, setTarget] = useState('')
  const [confirming, setConfirming] = useState(false)
  const ids = props.tasks.filter((t) => ticked.includes(t.id)).map((t) => t.id)
  const others = props.lists.filter((l) => l.id !== props.list.id)
  const none = ids.length === 0
  const tick = (next: string[]) => { setTicked(next); setConfirming(false) }
  const finish = (worked: boolean) => { if (worked) props.onDone() }

  return (
    <section className="task-view" aria-labelledby="view-title">
      <h1 id="view-title">{props.list.name}</h1>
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
```

## Out of scope
Saving (the page passes the actions in), and the styles (`styles-planner.css`).
