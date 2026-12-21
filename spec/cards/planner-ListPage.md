# planner ListPage.tsx

**File:** `src/planner/ListPage.tsx`
**Tests:** `tests/planner-ListPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/actions.ts`, `src/shared/router.ts`, `src/planner/views.ts`, `src/planner/focus.ts`, `src/planner/layouts.ts`, `src/planner/taskSort.ts`, `src/planner/TaskView.tsx`, `src/planner/ListTools.tsx`, `src/planner/SelectTasks.tsx`, `src/planner/ListFilters.tsx`, `src/planner/listFilter.ts`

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
import type { DateString, PlannerData } from './types.ts'
=======
import type { DateString, PlannerData, PlannerList as List, Task } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { SelectTasks } from './SelectTasks.tsx'

=======
import { SelectTasks } from './SelectTasks.tsx'
import { ListFilters, useListFilter } from './ListFilters.tsx'
import { filterTasks, isFiltered, NO_FILTER } from './listFilter.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  const tasks = sortTasks(listTasks(data, list.id), list.sort)
  const { extras, moveButtons } = data.settings
  if (selecting) return (
=======
  const tasks = sortTasks(listTasks(data, list.id), list.sort)
  if (selecting) return (
>>>>>>> REPLACE
<<<<<<< SEARCH
  )
  const tools = (
=======
  )
  // Each list keeps its own filter, so its part of the page starts afresh for each list.
  return <FilteredList key={list.id} data={data} today={today} list={list} tasks={tasks} lists={lists} selectedId={selectedId} actions={actions} go={go} onOpen={onOpen} />
}

interface FilteredListProps extends Pick<ListPageProps, 'data' | 'today' | 'selectedId' | 'actions' | 'go' | 'onOpen'> {
  list: List
  /** The list's tasks, in its order. */
  tasks: Task[]
  lists: List[]
}

/** The list's tasks, narrowed by its quick filters. */
function FilteredList({ data, today, list, tasks: all, lists, selectedId, actions, go, onOpen }: FilteredListProps): JSX.Element {
  const [chosen, setFilter] = useListFilter(list.id)
  const { extras, moveButtons } = data.settings
  const open = extras ? data.plans.filter((p) => !p.finished && p.deleted !== true) : undefined
  // A plan that has since finished or gone no longer narrows the list, so a filter never hides tasks unseen.
  const plan = chosen.plan === 'none' || (open ?? []).some((p) => p.id === chosen.plan) ? chosen.plan : 'all'
  const filter = extras ? { ...chosen, plan } : { ...NO_FILTER, due: chosen.due }
  const tasks = filterTasks(all, filter, today, (open ?? []).map((p) => p.id))
  const filtered = isFiltered(filter)
  const tools = (
>>>>>>> REPLACE
<<<<<<< SEARCH
  )
  return (
=======
  )
  const filters = <ListFilters filter={filter} onFilter={setFilter} plans={open} shown={tasks.length} total={all.length} />
  return (
>>>>>>> REPLACE
<<<<<<< SEARCH
      emptyText="No tasks in this list yet." onAdd={(title, repeat) => actions.addTask('list', list.id, title, repeat)} tools={tools}
      onMove={list.sort ? undefined : (id, direction) => { actions.move(id, direction) }}
      onOrder={list.sort ? undefined : (ids) => { actions.order(list.id, ids) }}
=======
      emptyText={filtered ? 'No tasks match these filters.' : 'No tasks in this list yet.'} onAdd={(title, repeat) => actions.addTask('list', list.id, title, repeat)} tools={<>{tools}{filters}</>}
      onMove={list.sort || filtered ? undefined : (id, direction) => { actions.move(id, direction) }}
      onOrder={list.sort || filtered ? undefined : (ids) => { actions.order(list.id, ids) }}
>>>>>>> REPLACE
```
