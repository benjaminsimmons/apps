import type { JSX, ReactNode } from 'react'
import type { DateString, ListSort, PlannerData, PlannerList as List, Task } from './types.ts'
import type { Actions } from './actions.ts'
import { routeHash } from '../shared/router.ts'
import { listTasks, liveLists } from './views.ts'
import { liveAreas } from './focus.ts'
import { layouts, taskLayout } from './layouts.ts'
import { rowFacts } from './rowFacts.ts'
import { listColour } from './listColours.ts'
import { listShow } from './listShow.ts'
import { listSorts, sortTasks } from './taskSort.ts'
import { liveFields } from './customFields.ts'
import { TaskView } from './TaskView.tsx'
import { SearchGrid } from './SearchGrid.tsx'
import { ListTools } from './ListTools.tsx'
import { SelectTasks } from './SelectTasks.tsx'
import { ListFilters, useListFilter } from './ListFilters.tsx'
import { FilterNote } from './FilterNote.tsx'
import { listExport, listFileName } from './listExport.ts'
import { exportJson } from './transfer.ts'
import { shareOrDownload } from '../shared/shareFile.ts'
import { listPlace, withoutDone } from './hideDone.ts'
import { HideDoneSwitch, useHideDone } from './HideDoneSwitch.tsx'
import { filterChoices, filterTasks, isFiltered, NO_FILTER } from './listFilter.ts'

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
  // Not remade for each list, so text being typed as the page changes list is kept.
  if (!selecting) return <FilteredList data={data} today={today} list={shown} sorts={sorts} tasks={tasks} lists={lists} selectedId={selectedId} actions={actions} go={go} onOpen={onOpen} />
  return <SelectList key={list.id} data={data} today={today} list={list} tasks={tasks.filter((t) => !t.done)} lists={lists} actions={actions}
    onDone={() => go(routeHash({ app: 'planner', view: 'list', id: list.id }))} />
}

/** The list's filter as chosen on this device, the tasks it leaves, and the open plans when the planning extras are on. */
function useShown(data: PlannerData, listId: string, all: Task[], today: DateString, extra?: ReactNode, noteOutside = false) {
  const [chosen, setFilter] = useListFilter(listId)
  const open = data.settings.extras ? data.plans.filter((p) => !p.finished && p.deleted !== true) : undefined
  // A plan that has since finished or gone no longer narrows the list, so a filter never hides tasks unseen.
  const plan = chosen.plan === 'none' || (open ?? []).some((p) => p.id === chosen.plan) ? chosen.plan : 'all'
  const filter = data.settings.extras ? { ...chosen, plan } : { ...NO_FILTER, due: chosen.due }
  const tasks = filterTasks(all, filter, today, (open ?? []).map((p) => p.id))
  const choices = filterChoices(all, open ?? [], filter, today)
  const filters = <ListFilters filter={filter} onFilter={setFilter} plans={open} shown={tasks.length} total={all.length} choices={choices} noteOutside={noteOutside}>{extra}</ListFilters>
  const note = isFiltered(filter) ? <FilterNote shown={tasks.length} total={all.length} onClear={() => setFilter(NO_FILTER)} /> : null
  return { tasks, open, filters, note, filtered: isFiltered(filter) }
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
    <SelectTasks list={list} tasks={tasks} lists={lists} today={today} plans={open} customFields={liveFields(data)}
      onComplete={actions.completeTasks} onMove={actions.moveTasks} onDelete={actions.deleteTasks} onChange={actions.editTasks} onDone={onDone}>
      {filters}
    </SelectTasks>
  )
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
  const [hideDone, setHideDone] = useHideDone(listPlace(list.id))
  const { tasks, filters, note, filtered } = useShown(data, list.id, withoutDone(all, hideDone), today, <HideDoneSwitch hide={hideDone} onHide={setHideDone} />, true)
  const emptyText = filtered ? 'No tasks match these filters.'
    : hideDone && all.some((t) => t.done) ? 'Nothing left to do. Completed tasks are hidden.' : 'No tasks in this list yet.'
  const { extras, moveButtons } = data.settings
  const tools = (
    <ListTools key={list.id} list={{ ...list, layoutId: list.layoutId ?? undefined }} onRename={(n) => actions.renameList(list.id, n)}
      onDelete={() => { if (actions.deleteList(list.id)) go(routeHash({ app: 'planner', view: 'my-day' })) }}
      layouts={layouts(data)} onLayout={(id) => { actions.setListLayout(list.id, id) }}
      areas={extras ? liveAreas(data) : undefined} onArea={(a) => { actions.listArea(list.id, a) }}
      onSort={(s, reverse) => { actions.listSort(list.id, s, reverse) }}
      onColour={(c) => { actions.listColour(list.id, c) }} onShow={(s) => { actions.listShow(list.id, s) }} sorts={sorts}
      onSelect={() => go(routeHash({ app: 'planner', view: 'list', id: list.id, params: { select: '1' } }))}
      onDuplicate={() => { const id = actions.duplicateList(list.id); if (id !== null) go(routeHash({ app: 'planner', view: 'list', id })) }}
      onPrint={() => { window.print() }}
      onExport={() => { const file = listExport(data, list.id); if (file !== null) void shareOrDownload(window, listFileName(list.name, today), exportJson(file), 'application/json', list.name) }}>
      {filters}
    </ListTools>
  )
  return (
    <TaskView title={list.name} colour={listColour(list)} subtitle="" tasks={tasks} lists={lists} showList={false} today={today} selectedId={selectedId}
      emptyText={emptyText} onAdd={(title, repeat) => actions.addTask('list', list.id, title, repeat)} tools={<>{tools}{note}</>}
      onMove={list.sort || filtered ? undefined : (id, direction) => { actions.move(id, direction) }}
      onOrder={list.sort || filtered ? undefined : (ids) => { actions.order(list.id, ids) }}
      moveButtons={moveButtons === true} plans={extras ? data.plans : undefined}
      onPriority={extras ? (id, priority) => { actions.save(id, { priority }) } : undefined}
      rowFacts={(t) => { const layout = taskLayout(data, t); return layout === null ? undefined : rowFacts(data, t, layout.id, today) }}
      grid={listShow(list) === 'grid' ? <SearchGrid data={data} tasks={tasks.filter((t) => !t.done)} layoutId={list.layoutId} onOpen={onOpen} onSave={actions.save} /> : undefined}
      onToggle={(id) => { actions.toggle(id) }} onImportant={(id) => { actions.important(id) }} onOpen={onOpen} />
  )
}
