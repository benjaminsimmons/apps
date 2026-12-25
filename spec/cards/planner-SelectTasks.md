# planner SelectTasks.tsx

**File:** `src/planner/SelectTasks.tsx`
**Tests:** `tests/planner-SelectTasks.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/tasks.ts`, `src/planner/sprintPick.ts`, `src/planner/selectPick.ts`, `src/planner/setField.ts`, `src/planner/PickList.tsx`, `src/planner/SetFieldBox.tsx`

## Purpose
The page for working through a list's tasks or search results and changing the ones selected together ("Planner: select several tasks in a list to complete, move or delete together"). It is laid out like the Plan a sprint page: each task goes from Not decided to Selected or Not selected, then the actions work on the Selected ones ("Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks").

## Interface
```ts
import type { JSX, ReactNode } from 'react'
import type { CustomField, DateString, FocusPlan, PlannerList, Task } from './types.ts'
import type { TaskChanges } from './tasks.ts'

/** What the selecting page can do to the selected tasks; Advanced search passes the same. */
export interface SelectActions {
  /** Every live list; the ones that are not this page's list can be moved to. */
  lists: PlannerList[]
  /** Today, for Add to My Day. */
  today?: DateString
  /** The open Focus plans, when the planning extras are on; Set field offers Priority, Focus plan and Size only then. */
  plans?: FocusPlan[]
  onComplete: (ids: string[]) => boolean
  onMove: (ids: string[], listId: string) => boolean
  onDelete: (ids: string[]) => boolean
  /** Makes one change to every selected task; Add to My Day and Set field show only when this is given. */
  onChange?: (ids: string[], changes: TaskChanges) => boolean
}

export interface SelectTasksProps extends SelectActions {
  /** The list whose tasks are being selected; left out for tasks from several lists. */
  list?: PlannerList
  /** The heading when there is no list. */
  title?: string
  /** The tasks to choose from, in the order shown. */
  tasks: Task[]
  /** The live custom fields Set field offers; none when left out. */
  customFields?: CustomField[]
  /** Shown above the tasks, such as the list's filters. */
  children?: ReactNode
  /** Goes back to the page the selecting started from. */
  onDone: () => void
}

export function SelectTasks(props: SelectTasksProps): JSX.Element
```

## Rules
- **pick-list**: under the heading, `children` and the tools, the tasks are a `PickList` with `SELECT_FILTERS`, `pickedCounts`, the shown filter (Not decided to start), the rows of `pickedRows` with `note` null, `SELECT_MOVES` and `onMove` running `pickOne`; no `onOpen`, so titles are plain text. There are no tick boxes. The picks are kept in the page's state only, as `Picks` from `selectPick.ts`.
- **moves**: each row's buttons move it between Not decided, Selected and Not selected at once; a `<p role="status">` in the actions reads `N tasks selected` (`1 task selected` for one), counting `selectedIds`.
- **tools**: a `<div className="select-tools">` with `Select all` (`pickAll`), `Select none` (`pickNone`) and `Cancel` (`onDone`), each `className="secondary"`. Any change to the picks cancels a Delete that is asking.
- **complete**: `Complete` calls `onComplete` with the selected ids, in the order shown, and goes back (`onDone`) only when it returns true. Disabled with nothing selected.
- **move**: when there is a list other than this page's list, a `<select aria-label="Move to">` (first `Move to a list`, value `''`, then those lists) and a `Move` button, disabled until something is selected and a list chosen, calling `onMove(ids, listId)` and going back only when it worked.
- **delete-asks**: `Delete`, disabled with nothing selected, asks first: `Delete N tasks? This cannot be undone.`, then `Yes, delete N tasks`, which calls `onDelete` and goes back when it worked, or `Keep them`.
- **my-day**: with `onChange` and `today`, `Add to My Day` calls `onChange(ids, { due: today })`, disabled with nothing selected, and goes back when it worked.
- **set-field** ("Set field in a task. Eg List, priority, importance, due date, custom field, focus plan etc"): with `onChange`, a `SetFieldBox` with `fields={setFields(props.plans, props.customFields ?? [])}`, `disabled` while nothing is selected, and `onSet` calling `onChange(ids, changes)` and going back when it worked. It replaces Set priority, Add to plan and Set waiting: none of those buttons remain.
- **set-field-extras**: without `onChange`, neither Add to My Day nor Set field shows.
- **titled** ("Combine filter, search and select to do bulk    Moves"): `list` may be left out: the heading is then `title` and every list can be moved to. `children`, such as the list's filters, show under the heading.
- **cancel**: with no tasks, a `<p className="empty">` reading `No tasks to select.` in place of the `PickList`; Cancel goes back.

## Shape
```tsx
const count = (n: number) => (n === 1 ? '1 task' : `${n} tasks`)

export function SelectTasks(props: SelectTasksProps): JSX.Element {
  const [picks, setPicks] = useState<Picks>({})
  const [filter, setFilter] = useState<PickFilter>('undecided')
  const [target, setTarget] = useState('')
  const [confirming, setConfirming] = useState(false)
  const ids = selectedIds(props.tasks, picks)
  const others = props.lists.filter((l) => l.id !== props.list?.id)
  const none = ids.length === 0
  const pick = (next: Picks) => { setPicks(next); setConfirming(false) }
  const finish = (worked: boolean) => { if (worked) props.onDone() }
  const change = (changes: TaskChanges) => finish(props.onChange?.(ids, changes) ?? false)

  return (
    <section className="task-view" aria-labelledby="view-title">
      <h1 id="view-title">{props.list?.name ?? props.title}</h1>
      {props.children}
      <div className="select-tools">
        <button type="button" className="secondary" onClick={() => pick(pickAll(props.tasks, picks))}>Select all</button>
        <button type="button" className="secondary" onClick={() => pick(pickNone(picks))}>Select none</button>
        <button type="button" className="secondary" onClick={props.onDone}>Cancel</button>
      </div>
      {props.tasks.length === 0 ? <p className="empty">No tasks to select.</p> : (
        <PickList filters={SELECT_FILTERS} counts={pickedCounts(props.tasks, picks)} filter={filter} onFilter={setFilter}
          rows={pickedRows(props.tasks, picks, filter).map((task) => ({ task, note: null }))} moves={SELECT_MOVES}
          onMove={(taskId, to) => pick(pickOne(picks, taskId, to))} />
      )}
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
            {props.onChange !== undefined && (
              <SetFieldBox fields={setFields(props.plans, props.customFields ?? [])} disabled={none} onSet={change} />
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
```

## Out of scope
Saving (the page passes the actions in), opening a task from this page, keeping the picks after leaving it, and the styles (`styles-planner.css` already styles every class used).

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** The page for working through a list's tasks or search results and changing the selected ones together. It is laid
 * out like the Plan a sprint page: each task goes from Not decided to Selected or Not selected, then the actions work on
 * the Selected ones ("Copy sprint planning layout and method for working through a list or search results to select
 * items then allow actions on selected tasks"). */
import { useState, type JSX, type ReactNode } from 'react'
import type { CustomField, DateString, FocusPlan, PlannerList, Task } from './types.ts'
import type { TaskChanges } from './tasks.ts'
import type { PickFilter } from './sprintPick.ts'
import { pickAll, pickedCounts, pickedRows, pickNone, pickOne, selectedIds, SELECT_FILTERS, SELECT_MOVES, type Picks } from './selectPick.ts'
import { setFields } from './setField.ts'
import { PickList } from './PickList.tsx'
import { SetFieldBox } from './SetFieldBox.tsx'

/** What the selecting page can do to the selected tasks; Advanced search passes the same. */
export interface SelectActions {
  /** Every live list; the ones that are not this page's list can be moved to. */
  lists: PlannerList[]
  /** Today, for Add to My Day. */
  today?: DateString
  /** The open Focus plans, when the planning extras are on; Set field offers Priority, Focus plan and Size only then. */
  plans?: FocusPlan[]
  onComplete: (ids: string[]) => boolean
  onMove: (ids: string[], listId: string) => boolean
  onDelete: (ids: string[]) => boolean
  /** Makes one change to every selected task; Add to My Day and Set field show only when this is given. */
  onChange?: (ids: string[], changes: TaskChanges) => boolean
}

export interface SelectTasksProps extends SelectActions {
  /** The list whose tasks are being selected; left out for tasks from several lists. */
  list?: PlannerList
  /** The heading when there is no list. */
  title?: string
  /** The tasks to choose from, in the order shown. */
  tasks: Task[]
  /** The live custom fields Set field offers; none when left out. */
  customFields?: CustomField[]
  /** Shown above the tasks, such as the list's filters. */
  children?: ReactNode
  /** Goes back to the page the selecting started from. */
  onDone: () => void
}

const count = (n: number) => (n === 1 ? '1 task' : `${n} tasks`)

export function SelectTasks(props: SelectTasksProps): JSX.Element {
  const [picks, setPicks] = useState<Picks>({})
  const [filter, setFilter] = useState<PickFilter>('undecided')
  const [target, setTarget] = useState('')
  const [confirming, setConfirming] = useState(false)
  const ids = selectedIds(props.tasks, picks)
  const others = props.lists.filter((l) => l.id !== props.list?.id)
  const none = ids.length === 0
  const pick = (next: Picks) => { setPicks(next); setConfirming(false) }
  const finish = (worked: boolean) => { if (worked) props.onDone() }
  const change = (changes: TaskChanges) => finish(props.onChange?.(ids, changes) ?? false)

  return (
    <section className="task-view" aria-labelledby="view-title">
      <h1 id="view-title">{props.list?.name ?? props.title}</h1>
      {props.children}
      <div className="select-tools">
        <button type="button" className="secondary" onClick={() => pick(pickAll(props.tasks, picks))}>Select all</button>
        <button type="button" className="secondary" onClick={() => pick(pickNone(picks))}>Select none</button>
        <button type="button" className="secondary" onClick={props.onDone}>Cancel</button>
      </div>
      {props.tasks.length === 0 ? <p className="empty">No tasks to select.</p> : (
        <PickList filters={SELECT_FILTERS} counts={pickedCounts(props.tasks, picks)} filter={filter} onFilter={setFilter}
          rows={pickedRows(props.tasks, picks, filter).map((task) => ({ task, note: null }))} moves={SELECT_MOVES}
          onMove={(taskId, to) => pick(pickOne(picks, taskId, to))} />
      )}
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
            {props.onChange !== undefined && (
              <SetFieldBox fields={setFields(props.plans, props.customFields ?? [])} disabled={none} onSet={change} />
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
```
