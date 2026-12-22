# planner ListPage.tsx

**File:** `src/planner/ListPage.tsx`
**Tests:** `tests/planner-ListPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/actions.ts`, `src/shared/router.ts`, `src/planner/views.ts`, `src/planner/focus.ts`, `src/planner/layouts.ts`, `src/planner/taskSort.ts`, `src/planner/customFields.ts`, `src/planner/TaskView.tsx`, `src/planner/ListTools.tsx`, `src/planner/SelectTasks.tsx`, `src/planner/ListFilters.tsx`, `src/planner/listFilter.ts`, `src/planner/listColours.ts`, `src/planner/listShow.ts`, `src/planner/SearchGrid.tsx`, `src/planner/rowFacts.ts`, `src/planner/listExport.ts`, `src/planner/transfer.ts`, `src/shared/shareFile.ts`

## Purpose
One list's page: its tasks, its options, and the page for changing several of its tasks together.
`PlannerApp.tsx` shows it for the address `#/planner/list/<id>`.

## Interface
```ts
export interface ListPageProps {
  data: PlannerData
  today: DateString
  listId: string | null
  /** True on the page for ticking several of the list's tasks. */
  selecting: boolean
  /** The task whose details are open, or null. */
  selectedId: string | null
  actions: Actions
  go: (hash: string) => void
  onOpen: (taskId: string) => void
}

export function ListPage(props: ListPageProps): JSX.Element
```

## Rules
- **missing-list**: when `listId` is not a live list, `<h1 id="view-title">` reads `List not found` and a `<p>` reads `This list no longer exists.`
- **tasks**: a `TaskView` titled with the list's name, with no subtitle, the list's tasks in the order its `sort` gives, and the empty text `No tasks in this list yet.` A task added there goes in this list.
- **sort-more** ("Increase sorting options on all list by various sort orders"): the Sort by choices are `listSorts(liveFields(data), settings.extras)`; a saved sort that is not among them (Priority or Focus plan with the extras off, a deleted field) counts as the user's own order. Tasks are sorted with the list's `sortReverse`, the live fields and the plans, and `onSort` saves both the sort and Reverse order.
- **sorted**: while the list has a `sort`, neither `onMove` nor `onOrder` is given, so its tasks cannot be dragged or moved. Otherwise they call `actions.move` and `actions.order`, and the move buttons show when the setting is on.
- **options**: `ListTools` is the page's `tools`. Deleting the list goes to My Day once `actions.deleteList` returns true. `Select tasks` goes to the same list with `select: '1'`.
- **extras**: only with the planning extras on does the page offer areas and show each task's Focus plan name.
- **selecting**: when `selecting` is true the page is `SelectTasks`, with the tasks still to do that the list's filters show, the filters above them, today, the open plans with the extras on, and `actions.editTasks` as `onChange`. When it is done it goes back to the list ("Combine filter, search and select to do bulk    Moves").
- **fresh-list**: `ListTools` and `SelectTasks` have the list's id as their `key`, so nothing typed or ticked follows you to another list.

- **row-priority** ("Set priority on list view"): with the planning extras on, `TaskView` gets `onPriority`, which saves `{ priority }` with `actions.save`; with them off it gets none.
- **filter-choices** ("Filters on a list should be filled with only options set on the list eg focus filter only includes docs plan entered on tasks on the list"): `ListFilters` gets `choices={filterChoices(all, open ?? [], filter, today)}` from the list's tasks, so it offers only what they have.
- **duplicate** ("Planner: duplicate a list"): `ListTools` gets `onDuplicate`, which calls `actions.duplicateList(list.id)` and, when it gives an id, goes to that list.
- **print** ("Planner: print a list"): `ListTools` gets `onPrint`, which calls `window.print()`.
- **colour** ("Planner: a colour theme for each list"): `ListTools` gets `onColour`, which calls `actions.listColour(list.id, c)`, and `TaskView` gets `colour={listColour(list)}`.
- **grid** ("Grid view should be available on all lists"): ListTools gets `onShow`, which calls `actions.listShow(list.id, show)`. When `listShow(list)` is `grid`, TaskView gets `grid`: a `SearchGrid` of the shown tasks still to do, with the list's `layoutId` and `onOpen`.
- **row-facts** ("In list view the fields displayed should match the chosen layout"): when `listLayout(data, list.id)` is not null, TaskView gets `rowFacts`: `(t) => rowFacts(data, t, list.layoutId, today)`; with no layout it gets none, so the rows look as before.
- **grid-edit** ("Grid view should allow in place editing of data"): the list's `SearchGrid` gets `onSave={actions.save}`.
- **task-layout** ("Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."): each task's row facts come from `taskLayout(data, task)`: `rowFacts(data, task, layout.id, today)` when it has one, undefined when not.
- **export** ("Export a list to json to email its details"): `onExport` makes `listExport(data, list.id)` and, when there is one, calls `shareOrDownload(window, listFileName(list.name, today), exportJson(file), 'application/json', list.name)`.
## Out of scope
Finding the list from the address, and the open task's details: `PlannerApp.tsx` does both.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { ListFilters, useListFilter } from './ListFilters.tsx'
import { filterChoices, filterTasks, isFiltered, NO_FILTER } from './listFilter.ts'
=======
import { ListFilters, useListFilter } from './ListFilters.tsx'
import { listExport, listFileName } from './listExport.ts'
import { exportJson } from './transfer.ts'
import { shareOrDownload } from '../shared/shareFile.ts'
import { filterChoices, filterTasks, isFiltered, NO_FILTER } from './listFilter.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
      onPrint={() => { window.print() }} />
=======
      onPrint={() => { window.print() }}
      onExport={() => { const file = listExport(data, list.id); if (file !== null) void shareOrDownload(window, listFileName(list.name, today), exportJson(file), 'application/json', list.name) }} />
>>>>>>> REPLACE
```
