# planner SearchGrid.tsx

**File:** `src/planner/SearchGrid.tsx`
**Tests:** `tests/planner-SearchGrid.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/query.ts`, `src/planner/tasks.ts`, `src/planner/gridCells.ts`, `src/planner/GridCell.tsx`, `src/planner/useTaskDrop.ts`

## Purpose
The results of an advanced search as a table. Tested through `AdvancedSearchView`.

## Rules
- **grid**: Title, then a column for each field of the layout; a title is a button that opens the task.
- **drag-rows** ("Have a sprint planning mode"): each `<tr>`, in search results and in a list's grid, is `draggable`; a drag that starts inside an `input`, `select` or `textarea` is cancelled with `e.preventDefault()` so the box keeps its text selection; otherwise its `onDragStart` sets `effectAllowed` to `move` and the data `text/plain` and `TASK_TYPE` (from `./useTaskDrop.ts`) to the task id.
- **edit** ("Grid view should allow in place editing of data"): with `onSave`, the title cell is a `span.grid-title` holding a `GridCell` for `title` (label `Title: <title>`) and a secondary button "Open" (`aria-label` `Open: <title>`) that opens the task; every other cell is a `GridCell` with `cellEditor(data, task, field)`, the label `<column>: <title>`, `cellText` as its text, and saves `onSave(task.id, cellChanges(field, value))`. Without `onSave` the grid is text, as before.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'
import type { PlannerData, Task } from './types.ts'
import type { TaskChanges } from './tasks.ts'
import { cellText, gridColumns } from './query.ts'
import { TASK_TYPE } from './useTaskDrop.ts'
import { cellChanges, cellEditor } from './gridCells.ts'
import { GridCell } from './GridCell.tsx'

export interface SearchGridProps {
  data: PlannerData
  tasks: Task[]
  layoutId: string | null | undefined
  onOpen: (taskId: string) => void
  /** Saves a change made in a cell; when given, the title and the fields that can be changed here are edited in place. */
  onSave?: (taskId: string, changes: TaskChanges) => boolean
}

/** The tasks as a table: Title, then a column for each field of the layout. Pressing a title, or Open beside it when the grid can be edited, opens the task; a row can be dragged onto a plan or list in the menu. */
export function SearchGrid({ data, tasks, layoutId, onOpen, onSave }: SearchGridProps): JSX.Element {
  const columns = gridColumns(data, layoutId)
  const title = (t: Task) => onSave === undefined
    ? <button type="button" className="link" onClick={() => onOpen(t.id)}>{t.title}</button>
    : (
      <span className="grid-title">
        <GridCell editor={cellEditor(data, t, 'title')} label={'Title: ' + t.title} text={t.title} onSave={(v) => onSave(t.id, cellChanges('title', v))} />
        <button type="button" className="secondary" aria-label={'Open: ' + t.title} onClick={() => onOpen(t.id)}>Open</button>
      </span>
    )
  return (
    <div className="search-grid">
      <table>
        <thead><tr><th scope="col">Title</th>{columns.map((c) => <th key={c.field} scope="col">{c.label}</th>)}</tr></thead>
        <tbody>
          {tasks.map((t) => (
            <tr key={t.id} draggable onDragStart={(e) => {
              // A drag that starts in a cell's box selects its text instead of moving the row.
              if ((e.target as HTMLElement).closest('input, select, textarea') !== null) { e.preventDefault(); return }
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', t.id)
              e.dataTransfer.setData(TASK_TYPE, t.id)
            }}>
              <td>{title(t)}</td>
              {columns.map((c) => (
                <td key={c.field}>
                  {onSave === undefined ? cellText(data, t, c.field)
                    : <GridCell editor={cellEditor(data, t, c.field)} label={c.label + ': ' + t.title} text={cellText(data, t, c.field)} onSave={(v) => onSave(t.id, cellChanges(c.field, v))} />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
```
