# planner AdvancedSearchView.tsx

**File:** `src/planner/AdvancedSearchView.tsx`
**Tests:** `tests/planner-AdvancedSearchView.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/query.ts`, `src/planner/searchDraft.ts`, `src/planner/layouts.ts`, `src/planner/ConditionRow.tsx`, `src/planner/SearchGrid.tsx`, `src/planner/searchActions.ts`, `src/planner/SelectTasks.tsx`, `src/planner/tasks.ts`, `src/planner/customFields.ts`

## Purpose
The Advanced search page.

## Rules
- **page**: Saved, Done, the groups with their conditions, Add OR group, Show as, the grid's layout, saving, and the results, which follow every change.
- **select** ("Combine filter, search and select to do bulk    Moves"): with `select` given and results found, a `Select` button turns the page into `SelectTasks` titled `Select search results` with the results. Its actions are `select`'s; Cancel, or an action that worked, brings the search back as it was.
- **select-fields** ("Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks"): `SelectTasks` also gets `customFields={liveFields(data)}`, so its Set field box offers the custom fields.
- **grid-edit** ("Grid view should allow in place editing of data"): the optional `onSave(taskId, changes)` is passed to the results' `SearchGrid`, so its cells are edited in place.

## Exact code
Written against the current file; the runner applies it and runs the checks.

```
<<<<<<< SEARCH
import type { TaskChanges } from './tasks.ts'
=======
import type { TaskChanges } from './tasks.ts'
import { liveFields } from './customFields.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
    return <SelectTasks {...props.select} title="Select search results" tasks={tasks} onDone={() => setSelecting(false)} />
=======
    return <SelectTasks {...props.select} title="Select search results" tasks={tasks} customFields={liveFields(data)} onDone={() => setSelecting(false)} />
>>>>>>> REPLACE
```
