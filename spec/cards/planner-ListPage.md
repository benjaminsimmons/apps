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
- **selecting**: when `selecting` is true the page is `SelectTasks`, with the tasks still to do that the list's filters show, the filters above them, today, the open plans with the extras on, and `actions.editTasks` as `onChange`. When it is done it goes back to the list ("Combine filter, search and select to do bulk    Moves").
- **fresh-list**: `ListTools` and `SelectTasks` have the list's id as their `key`, so nothing typed or ticked follows you to another list.

## Out of scope
Finding the list from the address, and the open task's details: `PlannerApp.tsx` does both.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  if (selecting) return (
    <SelectTasks key={list.id} list={list} tasks={tasks.filter((t) => !t.done)} lists={lists}
      onComplete={actions.completeTasks} onMove={actions.moveTasks} onDelete={actions.deleteTasks}
      onDone={() => go(routeHash({ app: 'planner', view: 'list', id: list.id }))} />
  )
  // Not remade for each list, so text being typed as the page changes list is kept.
  return <FilteredList data={data} today={today} list={shown} sorts={sorts} tasks={tasks} lists={lists} selectedId={selectedId} actions={actions} go={go} onOpen={onOpen} />
}

=======
  // Not remade for each list, so text being typed as the page changes list is kept.
  if (!selecting) return <FilteredList data={data} today={today} list={shown} sorts={sorts} tasks={tasks} lists={lists} selectedId={selectedId} actions={actions} go={go} onOpen={onOpen} />
  return <SelectList key={list.id} data={data} today={today} list={list} tasks={tasks.filter((t) => !t.done)} lists={lists} actions={actions}
    onDone={() => go(routeHash({ app: 'planner', view: 'list', id: list.id }))} />
}

/** The list's filter as chosen on this device, the tasks it leaves, and the open plans when the planning extras are on. */
function useShown(data: PlannerData, listId: string, all: Task[], today: DateString) {
  const [chosen, setFilter] = useListFilter(listId)
  const open = data.settings.extras ? data.plans.filter((p) => !p.finished && p.deleted !== true) : undefined
  // A plan that has since finished or gone no longer narrows the list, so a filter never hides tasks unseen.
  const plan = chosen.plan === 'none' || (open ?? []).some((p) => p.id === chosen.plan) ? chosen.plan : 'all'
  const filter = data.settings.extras ? { ...chosen, plan } : { ...NO_FILTER, due: chosen.due }
  const tasks = filterTasks(all, filter, today, (open ?? []).map((p) => p.id))
  const filters = <ListFilters filter={filter} onFilter={setFilter} plans={open} shown={tasks.length} total={all.length} />
  return { tasks, open, filters, filtered: isFiltered(filter) }
}

interface SelectListProps extends Pick<ListPageProps, 'data' | 'today' | 'actions'> {
  list: List
  /** The list's open tasks, in its order. */
  tasks: Task[]
  lists: List[]
  onDone: () => void
}

/** The page for ticking several of the list's tasks: only those its filters show can be ticked, and the filters stay above them. */
function SelectList({ data, today, list, tasks: all, lists, actions, onDone }: SelectListProps): JSX.Element {
  const { tasks, open, filters } = useShown(data, list.id, all, today)
  return (
    <SelectTasks list={list} tasks={tasks} lists={lists} today={today} plans={open}
      onComplete={actions.completeTasks} onMove={actions.moveTasks} onDelete={actions.deleteTasks} onChange={actions.editTasks} onDone={onDone}>
      {filters}
    </SelectTasks>
  )
}

>>>>>>> REPLACE
<<<<<<< SEARCH
  const [chosen, setFilter] = useListFilter(list.id)
  const { extras, moveButtons } = data.settings
  const open = extras ? data.plans.filter((p) => !p.finished && p.deleted !== true) : undefined
  // A plan that has since finished or gone no longer narrows the list, so a filter never hides tasks unseen.
  const plan = chosen.plan === 'none' || (open ?? []).some((p) => p.id === chosen.plan) ? chosen.plan : 'all'
  const filter = extras ? { ...chosen, plan } : { ...NO_FILTER, due: chosen.due }
  const tasks = filterTasks(all, filter, today, (open ?? []).map((p) => p.id))
  const filtered = isFiltered(filter)
  const tools = (
=======
  const { tasks, filters, filtered } = useShown(data, list.id, all, today)
  const { extras, moveButtons } = data.settings
  const tools = (
>>>>>>> REPLACE
<<<<<<< SEARCH
  )
  const filters = <ListFilters filter={filter} onFilter={setFilter} plans={open} shown={tasks.length} total={all.length} />
  return (
=======
  )
  return (
>>>>>>> REPLACE
```
