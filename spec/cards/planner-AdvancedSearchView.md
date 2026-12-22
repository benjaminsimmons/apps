# planner AdvancedSearchView.tsx

**File:** `src/planner/AdvancedSearchView.tsx`
**Tests:** `tests/planner-AdvancedSearchView.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/query.ts`, `src/planner/searchDraft.ts`, `src/planner/layouts.ts`, `src/planner/ConditionRow.tsx`, `src/planner/SearchGrid.tsx`, `src/planner/searchActions.ts`, `src/planner/SelectTasks.tsx`, `src/planner/tasks.ts`

## Purpose
The Advanced search page.

## Rules
- **page**: Saved, Done, the groups with their conditions, Add OR group, Show as, the grid's layout, saving, and the results, which follow every change.
- **select** ("Combine filter, search and select to do bulk    Moves"): with `select` given and results found, a `Select` button turns the page into `SelectTasks` titled `Select search results` with the results. Its actions are `select`'s; Cancel, or an action that worked, brings the search back as it was.
- **grid-edit** ("Grid view should allow in place editing of data"): the optional `onSave(taskId, changes)` is passed to the results' `SearchGrid`, so its cells are edited in place.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { SelectTasks, type SelectActions } from './SelectTasks.tsx'

=======
import { SelectTasks, type SelectActions } from './SelectTasks.tsx'
import type { TaskChanges } from './tasks.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  select?: SelectActions
}
=======
  select?: SelectActions
  /** Saves a change made in a grid cell; when given, the grid's cells are edited in place. */
  onSave?: (taskId: string, changes: TaskChanges) => boolean
}
>>>>>>> REPLACE
<<<<<<< SEARCH
      {draft.show === 'grid' ? <SearchGrid data={data} tasks={tasks} layoutId={draft.layoutId} onOpen={props.onOpen} /> : props.renderList(tasks)}
=======
      {draft.show === 'grid' ? <SearchGrid data={data} tasks={tasks} layoutId={draft.layoutId} onOpen={props.onOpen} onSave={props.onSave} /> : props.renderList(tasks)}
>>>>>>> REPLACE
```
