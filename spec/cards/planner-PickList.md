# planner PickList.tsx

**File:** `src/planner/PickList.tsx`
**Tests:** `tests/planner-PickList.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/sprintPick.ts`

## Purpose
The three-filter list the Plan a sprint page and the selecting page share ("Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks"): a button for each filter with its count, then the tasks under the one shown, each with a button to move it to either other filter. It only shows what it is given and calls its handlers.

## Interface
```ts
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

export function PickList(props: PickListProps): JSX.Element
```

## Rules
- **filters**: a `<div className="sprint-pick-filters" role="group" aria-label="Filter">` with one `<button type="button">` per filter, in the order given, reading the label, a space and the count (`Not decided 2`), with `aria-pressed` true only on the shown filter. Pressing one calls `onFilter` with its filter.
- **empty**: with no rows, a `<p className="hint">` reading `Nothing left to decide.` while `undecided` is shown, else `No tasks here.`; no list.
- **list**: otherwise a `<ul className="sprint-pick-list">` whose `aria-label` is the shown filter's label, one `<li>` per row, keyed by the task id. Each `<li>` holds a `<div className="sprint-pick-row">` with the title and, when the task has an `estimate`, a `<span className="sprint-pick-estimate">` with `aria-label` `Size ` and the estimate; then, when `note` is not null, a `<p className="sprint-pick-other">` reading the note.
- **open**: with `onOpen`, the title is a `<button type="button" className="sprint-pick-title">` with `title` the task's title, calling `onOpen(task.id)`; without it, a `<span className="sprint-pick-title">` with the same `title`.
- **moves**: after those, a `<div className="sprint-pick-moves">` with a `<button type="button">` for each filter other than the shown one, in the order `in`, `out`, `undecided`, reading `moves[to]`, with `aria-label` `moves[to] + ': ' + task.title`, calling `onMove(task.id, to)`.

## Shape
```tsx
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
```

## Out of scope
Working out the rows and counts (`sprintPick.ts`, `selectPick.ts`), and the styles, which already exist for these classes in `styles-planner.css`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
