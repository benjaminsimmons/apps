import type { JSX } from 'react'
import type { DateString, ListSort, PlannerData, PlannerList as List, Task } from './types.ts'
import type { Actions } from './actions.ts'
import { routeHash } from '../shared/router.ts'
import { listTasks, liveLists } from './views.ts'
import { liveAreas } from './focus.ts'
import { layouts } from './layouts.ts'
import { listSorts, sortTasks } from './taskSort.ts'
import { liveFields } from './customFields.ts'
import { TaskView } from './TaskView.tsx'
import { ListTools } from './ListTools.tsx'
import { SelectTasks } from './SelectTasks.tsx'
import { ListFilters, useListFilter } from './ListFilters.tsx'
import { filterTasks, isFiltered, NO_FILTER } from './listFilter.ts'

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

/** One list: its tasks, its options, and the page for changing several tasks together. */
export function ListPage({ data, today, listId, selecting, selectedId, actions, go, onOpen }: ListPageProps): JSX.Element {
  const lists = liveLists(data)
  const list = lists.find((l) => l.id === listId)
  if (list === undefined) return <section aria-labelledby="view-title"><h1 id="view-title">List not found</h1><p>This list no longer exists.</p></section>

  // A sort that is no longer offered, such as Priority with the planning extras off or a deleted field, leaves the user's own order.
  const fields = liveFields(data)
  const sorts = listSorts(fields, data.settings.extras)
  const sort = sorts.some(([s]) => s === list.sort) ? list.sort ?? null : null
  const tasks = sortTasks(listTasks(data, list.id), sort, { reverse: list.sortReverse, fields, plans: data.plans })
  const shown = { ...list, sort }
  if (selecting) return (
    <SelectTasks key={list.id} list={list} tasks={tasks.filter((t) => !t.done)} lists={lists}
      onComplete={actions.completeTasks} onMove={actions.moveTasks} onDelete={actions.deleteTasks}
      onDone={() => go(routeHash({ app: 'planner', view: 'list', id: list.id }))} />
  )
  // Not remade for each list, so text being typed as the page changes list is kept.
  return <FilteredList data={data} today={today} list={shown} sorts={sorts} tasks={tasks} lists={lists} selectedId={selectedId} actions={actions} go={go} onOpen={onOpen} />
}

interface FilteredListProps extends Pick<ListPageProps, 'data' | 'today' | 'selectedId' | 'actions' | 'go' | 'onOpen'> {
  list: List
  /** The Sort by choices. */
  sorts: [ListSort, string][]
  /** The list's tasks, in its order. */
  tasks: Task[]
  lists: List[]
}

/** The list's tasks, narrowed by its quick filters. */
function FilteredList({ data, today, list, sorts, tasks: all, lists, selectedId, actions, go, onOpen }: FilteredListProps): JSX.Element {
  const [chosen, setFilter] = useListFilter(list.id)
  const { extras, moveButtons } = data.settings
  const open = extras ? data.plans.filter((p) => !p.finished && p.deleted !== true) : undefined
  // A plan that has since finished or gone no longer narrows the list, so a filter never hides tasks unseen.
  const plan = chosen.plan === 'none' || (open ?? []).some((p) => p.id === chosen.plan) ? chosen.plan : 'all'
  const filter = extras ? { ...chosen, plan } : { ...NO_FILTER, due: chosen.due }
  const tasks = filterTasks(all, filter, today, (open ?? []).map((p) => p.id))
  const filtered = isFiltered(filter)
  const tools = (
    <ListTools key={list.id} list={{ ...list, layoutId: list.layoutId ?? undefined }} onRename={(n) => actions.renameList(list.id, n)}
      onDelete={() => { if (actions.deleteList(list.id)) go(routeHash({ app: 'planner', view: 'my-day' })) }}
      layouts={layouts(data)} onLayout={(id) => { actions.setListLayout(list.id, id) }}
      areas={extras ? liveAreas(data) : undefined} onArea={(a) => { actions.listArea(list.id, a) }}
      onSort={(s, reverse) => { actions.listSort(list.id, s, reverse) }} sorts={sorts}
      onSelect={() => go(routeHash({ app: 'planner', view: 'list', id: list.id, params: { select: '1' } }))} />
  )
  const filters = <ListFilters filter={filter} onFilter={setFilter} plans={open} shown={tasks.length} total={all.length} />
  return (
    <TaskView title={list.name} subtitle="" tasks={tasks} lists={lists} showList={false} today={today} selectedId={selectedId}
      emptyText={filtered ? 'No tasks match these filters.' : 'No tasks in this list yet.'} onAdd={(title, repeat) => actions.addTask('list', list.id, title, repeat)} tools={<>{tools}{filters}</>}
      onMove={list.sort || filtered ? undefined : (id, direction) => { actions.move(id, direction) }}
      onOrder={list.sort || filtered ? undefined : (ids) => { actions.order(list.id, ids) }}
      moveButtons={moveButtons === true} plans={extras ? data.plans : undefined}
      onToggle={(id) => { actions.toggle(id) }} onImportant={(id) => { actions.important(id) }} onOpen={onOpen} />
  )
}
