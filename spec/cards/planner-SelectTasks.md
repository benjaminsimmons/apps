# planner SelectTasks.tsx

**File:** `src/planner/SelectTasks.tsx`
**Tests:** `tests/planner-SelectTasks.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/tasks.ts`

## Purpose
The page for ticking several tasks of a list and changing them together ("Planner: select several tasks in a list to complete, move or delete together").

## Interface
```ts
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
  /** Makes one change to every ticked task; Add to My Day, Set priority and Add to plan show only when this is given. */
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

export function SelectTasks(props: SelectTasksProps): JSX.Element
```

## Rules
- **ticks**: a tick box per task, Select all, Select none and Cancel; the count of ticked tasks is a `role="status"`.
- **acts**: Complete, Move (once a list is chosen) and Delete act on the ticked tasks, in the order shown, and go back to the list only when the change worked. They are disabled with nothing ticked.
- **bulk-more** ("Add more bulk actions using select eg apply priority, add to my day, add to focus plan"): with `onChange` and `today`, `Add to My Day` calls `onChange(ids, { due: today })`. With `onChange` and `plans` (the planning extras), a `Priority` drop-down (High, Medium, Low, No priority) and `Set priority` call `onChange(ids, { priority })`, and, when there are plans, a `Focus plan` drop-down and `Add to plan` call `onChange(ids, { focusId })`. Each is disabled until something is ticked and chosen, and goes back when the change worked.
- **titled** ("Combine filter, search and select to do bulk    Moves"): `list` may be left out: the heading is then `title` and every list can be moved to. `children`, such as the list's filters, show under the heading. The actions are the exported `SelectActions`, which Advanced search passes on.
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

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { useState, type JSX } from 'react'
import type { PlannerList, Task } from './types.ts'
=======
import { useState, type JSX, type ReactNode } from 'react'
import type { DateString, FocusPlan, PlannerList, Priority, Task } from './types.ts'
import type { TaskChanges } from './tasks.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
export interface SelectTasksProps {
  /** The list whose tasks are being selected. */
  list: PlannerList
  /** The list's open tasks, in the order the list shows them. */
  tasks: Task[]
  /** Every live list; the ones that are not this one can be moved to. */
  lists: PlannerList[]
  onComplete: (ids: string[]) => boolean
=======
/** What the selecting page can do to the ticked tasks; Advanced search passes the same. */
export interface SelectActions {
  /** Every live list; the ones that are not this page's list can be moved to. */
  lists: PlannerList[]
  /** Today, for Add to My Day. */
  today?: DateString
  /** The open Focus plans, when the planning extras are on; Set priority and Add to plan show only then. */
  plans?: FocusPlan[]
  onComplete: (ids: string[]) => boolean
>>>>>>> REPLACE
<<<<<<< SEARCH
  /** Goes back to the list's page. */
=======
  /** Makes one change to every ticked task; Add to My Day, Set priority and Add to plan show only when this is given. */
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
>>>>>>> REPLACE
<<<<<<< SEARCH
const count = (n: number) => (n === 1 ? '1 task' : `${n} tasks`)

=======
const count = (n: number) => (n === 1 ? '1 task' : `${n} tasks`)
const PRIORITIES: [Priority, string][] = [['high', 'High'], ['medium', 'Medium'], ['low', 'Low'], ['', 'No priority']]

>>>>>>> REPLACE
<<<<<<< SEARCH
  const [target, setTarget] = useState('')
  const [confirming, setConfirming] = useState(false)
=======
  const [target, setTarget] = useState('')
  const [priority, setPriority] = useState<Priority | null>(null)
  const [plan, setPlan] = useState('')
  const [confirming, setConfirming] = useState(false)
>>>>>>> REPLACE
<<<<<<< SEARCH
  const others = props.lists.filter((l) => l.id !== props.list.id)
=======
  const others = props.lists.filter((l) => l.id !== props.list?.id)
>>>>>>> REPLACE
<<<<<<< SEARCH
  const finish = (worked: boolean) => { if (worked) props.onDone() }

=======
  const finish = (worked: boolean) => { if (worked) props.onDone() }
  const change = (changes: TaskChanges) => finish(props.onChange?.(ids, changes) ?? false)

>>>>>>> REPLACE
<<<<<<< SEARCH
      <h1 id="view-title">{props.list.name}</h1>
=======
      <h1 id="view-title">{props.list?.name ?? props.title}</h1>
      {props.children}
>>>>>>> REPLACE
<<<<<<< SEARCH
            <button type="button" disabled={none} onClick={() => finish(props.onComplete(ids))}>Complete</button>
            {others.length > 0 && (
=======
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
            {others.length > 0 && (
>>>>>>> REPLACE
```
