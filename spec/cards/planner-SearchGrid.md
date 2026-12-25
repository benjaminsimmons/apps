# planner SearchGrid.tsx

**File:** `src/planner/SearchGrid.tsx`
**Tests:** `tests/planner-SearchGrid.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/query.ts`, `src/planner/tasks.ts`, `src/planner/gridCells.ts`, `src/planner/GridCell.tsx`, `src/planner/useTaskDrop.ts`, `src/planner/layouts.ts`

## Purpose
The results of an advanced search as a table. Tested through `AdvancedSearchView`.

## Rules
- **grid**: Title, then a column for each field of the layout; a title is a button that opens the task.
- **drag-rows** ("Have a sprint planning mode"): each `<tr>`, in search results and in a list's grid, is `draggable`; a drag that starts inside an `input`, `select` or `textarea` is cancelled with `e.preventDefault()` so the box keeps its text selection; otherwise its `onDragStart` sets `effectAllowed` to `move` and the data `text/plain` and `TASK_TYPE` (from `./useTaskDrop.ts`) to the task id.
- **edit** ("Grid view should allow in place editing of data"): with `onSave`, the title cell is a `span.grid-title` holding a `GridCell` for `title` (label `Title: <title>`) and a secondary button "Open" (`aria-label` `Open: <title>`) that opens the task; every other cell is a `GridCell` with `cellEditor(data, task, field)`, the label `<column>: <title>`, `cellText` as its text, and saves `onSave(task.id, cellChanges(field, value))`. Without `onSave` the grid is text, as before.
- **task-layout** ("Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."): for a task with `ownLayout`, a column whose field that layout does not have is an empty `<td className="grid-off">`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { GridCell } from './GridCell.tsx'

=======
import { GridCell } from './GridCell.tsx'
import { ownLayout } from './layouts.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
/** The tasks as a table: Title, then a column for each field of the layout. Pressing a title, or Open beside it when the grid can be edited, opens the task; a row can be dragged onto a plan or list in the menu. */
=======
/** The tasks as a table: Title, then a column for each field of the layout; a task with a layout of its own leaves the cells of the fields it does not show empty. Pressing a title, or Open beside it when the grid can be edited, opens the task; a row can be dragged onto a plan or list in the menu. */
>>>>>>> REPLACE
<<<<<<< SEARCH
              {columns.map((c) => (
=======
              {columns.map((c) => ownLayout(data, t)?.fields.includes(c.field) === false ? <td key={c.field} className="grid-off" /> : (
>>>>>>> REPLACE
```
