# planner AdvancedSearchView.tsx

**File:** `src/planner/AdvancedSearchView.tsx`
**Tests:** `tests/planner-AdvancedSearchView.test.tsx`, `tests/planner-AdvancedSearchView-start.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/query.ts`, `src/planner/searchDraft.ts`, `src/planner/layouts.ts`, `src/planner/ConditionRow.tsx`, `src/planner/SearchGrid.tsx`, `src/planner/searchActions.ts`, `src/planner/SelectTasks.tsx`, `src/planner/tasks.ts`, `src/planner/customFields.ts`

## Purpose
The Advanced search page.

## Interface
```ts
import type { JSX } from 'react'
import type { Condition, PlannerData, Task } from './types.ts'
import type { SearchActions } from './searchActions.ts'
import type { SelectActions } from './SelectTasks.tsx'
import type { TaskChanges } from './tasks.ts'

export interface AdvancedSearchViewProps {
  data: PlannerData
  actions: SearchActions
  newId: () => string
  onOpen: (taskId: string) => void
  /** Draws the results as Planner's usual task list. */
  renderList: (tasks: Task[]) => JSX.Element
  /** What can be done to results ticked after pressing Select; the Select button shows only when this is given. */
  select?: SelectActions
  /** Saves a change made in a grid cell; when given, the grid's cells are edited in place. */
  onSave?: (taskId: string, changes: TaskChanges) => boolean
  /** The conditions the page starts with, such as the words typed and the list searched from; none when left out. */
  start?: Condition[][]
}

export function AdvancedSearchView(props: AdvancedSearchViewProps): JSX.Element
```

## Rules
- **page**: Saved, Done, the groups with their conditions, Add OR group, Show as, the grid's layout, saving, and the results, which follow every change.
- **select** ("Combine filter, search and select to do bulk    Moves"): with `select` given and results found, a `Select` button turns the page into `SelectTasks` titled `Select search results` with the results. Its actions are `select`'s; Cancel, or an action that worked, brings the search back as it was.
- **select-fields** ("Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks"): `SelectTasks` also gets `customFields={liveFields(data)}`, so its Set field box offers the custom fields.
- **grid-edit** ("Grid view should allow in place editing of data"): the optional `onSave(taskId, changes)` is passed to the results' `SearchGrid`, so its cells are edited in place.
- **start** ("Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"): the draft starts as a new search (Done `Open`, shown as a list, no layout, nothing chosen under Saved) whose groups are `start`, or none when `start` is left out: `useState<Draft>(() => ({ ...EMPTY, groups: start ?? [] }))`. Each condition shows and changes as any other, so the List condition's lists can be ticked or unticked and its Remove takes it off, searching every list. Because a new search with conditions counts as not saved, choosing a saved search first asks `Your changes to this search are not saved. Leave them?`, as now. Choosing "New search" under Saved still starts with no conditions. The page reads `start` only when it is first drawn: `PlannerApp` gives it a `key` from the address, so a new start draws a new page.

## Out of scope
Which conditions a search starts with: `searchStart.ts`, through `PlannerApp.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  onSave?: (taskId: string, changes: TaskChanges) => boolean
}
=======
  onSave?: (taskId: string, changes: TaskChanges) => boolean
  /** The conditions the page starts with, such as the words typed and the list searched from; none when left out. */
  start?: Condition[][]
}
>>>>>>> REPLACE
<<<<<<< SEARCH
  const { data, actions } = props
  const [draft, setDraft] = useState<Draft>(EMPTY)
=======
  const { data, actions, start } = props
  const [draft, setDraft] = useState<Draft>(() => ({ ...EMPTY, groups: start ?? [] }))
>>>>>>> REPLACE
```
