/** The page for working through a list's tasks or search results and changing the selected ones together. It is laid
 * out like the Sprints page's Choose tasks tab: each task goes from Not decided to Selected or Not selected, then the actions work on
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
