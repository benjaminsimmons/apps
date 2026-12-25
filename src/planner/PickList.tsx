/** The three-filter list the Plan a sprint page and the selecting page share ("Copy sprint planning layout and method
 * for working through a list or search results to select items then allow actions on selected tasks"): a button for
 * each filter with its count, then the tasks under the one shown, each with a button to move it to either other filter. */
import type { JSX } from 'react'
import type { Task } from './types.ts'
import type { PickFilter } from './sprintPick.ts'

/** A task on the list, and a line under it, such as the other plan it is in; null for none. */
export interface PickListRow { task: Task; note: string | null }

export interface PickListProps {
  /** The three filters with their names, in the order shown, such as `FILTERS` from `sprintPick.ts`. */
  filters: { filter: PickFilter; label: string }[]
  /** How many tasks each filter holds. */
  counts: Record<PickFilter, number>
  /** The filter shown. */
  filter: PickFilter
  onFilter: (filter: PickFilter) => void
  /** The tasks under the filter shown, in order. */
  rows: PickListRow[]
  /** The text of the button that moves a task to each filter. */
  moves: Record<PickFilter, string>
  onMove: (taskId: string, to: PickFilter) => void
  /** Opens a task's details; without it the titles are plain text. */
  onOpen?: (taskId: string) => void
}

const ORDER: PickFilter[] = ['in', 'out', 'undecided']

export function PickList({ filters, counts, filter, onFilter, rows, moves, onMove, onOpen }: PickListProps): JSX.Element {
  const moveTo = ORDER.filter((f) => f !== filter)
  return (
    <>
      <div className="sprint-pick-filters" role="group" aria-label="Filter">
        {filters.map(({ filter: f, label }) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => onFilter(f)}>{label} {counts[f]}</button>
        ))}
      </div>
      {rows.length === 0 ? <p className="hint">{filter === 'undecided' ? 'Nothing left to decide.' : 'No tasks here.'}</p> : (
        <ul className="sprint-pick-list" aria-label={filters.find((x) => x.filter === filter)?.label}>
          {rows.map(({ task, note }) => (
            <li key={task.id}>
              <div className="sprint-pick-row">
                {onOpen !== undefined
                  ? <button type="button" className="sprint-pick-title" title={task.title} onClick={() => onOpen(task.id)}>{task.title}</button>
                  : <span className="sprint-pick-title" title={task.title}>{task.title}</span>}
                {task.estimate !== undefined && <span className="sprint-pick-estimate" aria-label={'Size ' + task.estimate}>{task.estimate}</span>}
              </div>
              {note !== null && <p className="sprint-pick-other">{note}</p>}
              <div className="sprint-pick-moves">
                {moveTo.map((to) => (
                  <button key={to} type="button" aria-label={moves[to] + ': ' + task.title} onClick={() => onMove(task.id, to)}>{moves[to]}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
