# planner ListPage.tsx

**File:** `src/planner/ListPage.tsx`
**Tests:** `tests/planner-ListPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/actions.ts`, `src/shared/router.ts`, `src/planner/views.ts`, `src/planner/focus.ts`, `src/planner/layouts.ts`, `src/planner/taskSort.ts`, `src/planner/customFields.ts`, `src/planner/TaskView.tsx`, `src/planner/ListTools.tsx`, `src/planner/SelectTasks.tsx`, `src/planner/ListFilters.tsx`, `src/planner/listFilter.ts`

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
- **selecting**: when `selecting` is true the page is `SelectTasks`, with the tasks still to do. When it is done it goes back to the list.
- **fresh-list**: `ListTools` and `SelectTasks` have the list's id as their `key`, so nothing typed or ticked follows you to another list.

## Out of scope
Finding the list from the address, and the open task's details: `PlannerApp.tsx` does both.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { DateString, PlannerData, PlannerList as List, Task } from './types.ts'
=======
import type { DateString, ListSort, PlannerData, PlannerList as List, Task } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { sortTasks } from './taskSort.ts'
=======
import { listSorts, sortTasks } from './taskSort.ts'
import { liveFields } from './customFields.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const tasks = sortTasks(listTasks(data, list.id), list.sort)
=======
  // A sort that is no longer offered, such as Priority with the planning extras off or a deleted field, leaves the user's own order.
  const fields = liveFields(data)
  const sorts = listSorts(fields, data.settings.extras)
  const sort = sorts.some(([s]) => s === list.sort) ? list.sort ?? null : null
  const tasks = sortTasks(listTasks(data, list.id), sort, { reverse: list.sortReverse, fields, plans: data.plans })
  const shown = { ...list, sort }
>>>>>>> REPLACE
<<<<<<< SEARCH
  return <FilteredList data={data} today={today} list={list} tasks={tasks} lists={lists} selectedId={selectedId} actions={actions} go={go} onOpen={onOpen} />
=======
  return <FilteredList data={data} today={today} list={shown} sorts={sorts} tasks={tasks} lists={lists} selectedId={selectedId} actions={actions} go={go} onOpen={onOpen} />
>>>>>>> REPLACE
<<<<<<< SEARCH
  list: List
  /** The list's tasks, in its order. */
=======
  list: List
  /** The Sort by choices. */
  sorts: [ListSort, string][]
  /** The list's tasks, in its order. */
>>>>>>> REPLACE
<<<<<<< SEARCH
function FilteredList({ data, today, list, tasks: all, lists, selectedId, actions, go, onOpen }: FilteredListProps): JSX.Element {
=======
function FilteredList({ data, today, list, sorts, tasks: all, lists, selectedId, actions, go, onOpen }: FilteredListProps): JSX.Element {
>>>>>>> REPLACE
<<<<<<< SEARCH
      onSort={(s) => { actions.listSort(list.id, s) }}
=======
      onSort={(s, reverse) => { actions.listSort(list.id, s, reverse) }} sorts={sorts}
>>>>>>> REPLACE
```
