# planner SearchGrid.tsx

**File:** `src/planner/SearchGrid.tsx`
**Tests:** none
**Depends on:** `src/planner/types.ts`, `src/planner/query.ts`, `src/planner/useTaskDrop.ts`

## Purpose
The results of an advanced search as a table. Tested through `AdvancedSearchView`.

## Rules
- **grid**: Title, then a column for each field of the layout; a title is a button that opens the task.
- **drag-rows** ("Have a sprint planning mode"): each result `<tr>` is `draggable`; its `onDragStart` sets `effectAllowed` to `move` and the data `text/plain` and `TASK_TYPE` (from `./useTaskDrop.ts`) to the task id.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { cellText, gridColumns } from './query.ts'

=======
import { cellText, gridColumns } from './query.ts'
import { TASK_TYPE } from './useTaskDrop.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
/** The results as a table: Title, then a column for each field of the layout. Pressing a title opens the task. */
=======
/** The results as a table: Title, then a column for each field of the layout. Pressing a title opens the task; a row can be dragged onto a plan or list in the menu. */
>>>>>>> REPLACE
<<<<<<< SEARCH
            <tr key={t.id}>
=======
            <tr key={t.id} draggable onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', t.id)
              e.dataTransfer.setData(TASK_TYPE, t.id)
            }}>
>>>>>>> REPLACE
```
