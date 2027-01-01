import { ShareNote } from '../shared/ShareContext.tsx'
import { useState, type JSX, type ReactNode } from 'react'
import type { DateString, ListSort, PlannerData, PlannerList as List, Task } from './types.ts'
import type { Actions } from './actions.ts'
import { routeHash } from '../shared/router.ts'
import { useHome } from './appParts.ts'
import { hasWords, listTasks, liveLists } from './views.ts'
import { startParams } from './searchStart.ts'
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
import { ListSearch } from './ListSearch.tsx'
import { FilterNote } from './FilterNote.tsx'
import { listExport, listFileName } from './listExport.ts'
import { exportJson } from './transfer.ts'
import { useAppName } from './appParts.ts'
import { openPlans } from './planViews.ts'
import { plansFor } from './plannerOnly.ts'
import { hasMoved } from './finishedWork.ts'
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
  /** The data with the text of finished work read back in, for exporting the list. */
  withDocuments?: (file: PlannerData) => Promise<{ data: PlannerData; missing: number }>
}

/** One list: its tasks, its options, and the page for changing several tasks together. */
export function ListPage({ data, today, listId, selecting, selectedId, actions, go, onOpen, withDocuments }: ListPageProps): JSX.Element {
  // Before any return, so the hooks run in the same order every time.
  const { app } = useHome()
  const [search, setSearch] = useState({ listId, words: '' })
  if (search.listId !== listId) setSearch({ listId, words: '' })
  const words = search.listId === listId ? search.words : ''
  const onWords = (next: string) => setSearch({ listId, words: next })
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
  if (!selecting) return <FilteredList data={data} today={today} list={shown} sorts={sorts} tasks={tasks} lists={lists} selectedId={selectedId} actions={actions} go={go} onOpen={onOpen}
    words={words} onWords={onWords} withDocuments={withDocuments} />
  return <SelectList key={list.id} data={data} today={today} list={list} tasks={tasks.filter((t) => !t.done)} lists={lists} actions={actions}
    words={words} onWords={onWords} onDone={() => go(routeHash({ app, view: 'list', id: list.id }))} />
}

/** The list's filter as chosen on this device, the tasks it leaves, and the open plans when the planning extras are on.
 * `folded`: the filters go inside List options, so the search box and the Showing line (`note`) are left for the page to show in sight. */
function useShown(data: PlannerData, listId: string, all: Task[], today: DateString, words: string, onWords: (w: string) => void, extra?: ReactNode, folded = false) {
  const [chosen, setFilter] = useListFilter(listId)
  const app = useAppName()
  const open = data.settings.extras ? plansFor(data, app).filter((p) => !p.finished && p.deleted !== true) : undefined
  // A plan that has since finished or gone no longer narrows the list, so a filter never hides tasks unseen.
  const plan = chosen.plan === 'none' || (open ?? []).some((p) => p.id === chosen.plan) ? chosen.plan : 'all'
  const filter = data.settings.extras ? { ...chosen, plan } : { ...NO_FILTER, due: chosen.due }
  const tasks = filterTasks(all, filter, today, openPlans(data).map((p) => p.id)).filter((t) => hasWords(t, words))
  const searching = words.trim() !== ''
  const filtered = isFiltered(filter) || searching
  const choices = filterChoices(all, open ?? [], filter, today, openPlans(data).map((p) => p.id))
  const filters = <ListFilters filter={filter} onFilter={setFilter} plans={open} shown={tasks.length} total={all.length} choices={choices}
    words={words} onWords={folded ? undefined : onWords} noteOutside={folded}>{extra}</ListFilters>
  const note = filtered ? <FilterNote shown={tasks.length} total={all.length} onClear={() => { setFilter(NO_FILTER); onWords('') }} /> : null
  return { tasks, open, filters, note, filtered, searching }
}

/** The list's search words, and what changes them. */
interface WordsProps {
  words: string
  onWords: (words: string) => void
}

interface SelectListProps extends Pick<ListPageProps, 'data' | 'today' | 'actions'>, WordsProps {
  list: List
  /** The list's open tasks, in its order. */
  tasks: Task[]
  lists: List[]
  onDone: () => void
}

/** The page for ticking several of the list's tasks: only those its filters show can be ticked, and the filters stay above them. */
function SelectList({ data, today, list, tasks: all, lists, actions, onDone, words, onWords }: SelectListProps): JSX.Element {
  const { tasks, open, filters } = useShown(data, list.id, all, today, words, onWords)
  return (
    <SelectTasks list={list} tasks={tasks} lists={lists} today={today} plans={open} customFields={liveFields(data)}
      onComplete={actions.completeTasks} onMove={actions.moveTasks} onDelete={actions.deleteTasks} onChange={actions.editTasks} onDone={onDone}>
      {filters}
    </SelectTasks>
  )
}

interface FilteredListProps extends Pick<ListPageProps, 'data' | 'today' | 'selectedId' | 'actions' | 'go' | 'onOpen' | 'withDocuments'>, WordsProps {
  list: List
  /** The Sort by choices. */
  sorts: [ListSort, string][]
  /** The list's tasks, in its order. */
  tasks: Task[]
  lists: List[]
}

/** The list's tasks, narrowed by its quick filters. */
function FilteredList({ data, today, list, sorts, tasks: all, lists, selectedId, actions, go, onOpen, words, onWords, withDocuments }: FilteredListProps): JSX.Element {
  const { app, home } = useHome()
  const [notExported, setNotExported] = useState(0)
  const exportList = async (list: { id: string, name: string }) => {
    const file = listExport(data, list.id)
    if (file === null) return
    // Read only when there is something to read: a phone opens its share sheet only straight after a tap, and downloads otherwise.
    const { data: full, missing } = withDocuments !== undefined && file.tasks.some(hasMoved) ? await withDocuments(file) : { data: file, missing: 0 }
    setNotExported(missing)
    await shareOrDownload(window, listFileName(list.name, today), exportJson(full), 'application/json', list.name)
  }
  const [hideDone, setHideDone] = useHideDone(listPlace(list.id))
  const advanced = () => go(routeHash({ app, view: 'advanced-search', params: startParams({ words, listIds: [list.id] }) }))
  const { tasks, filters, note, filtered, searching } = useShown(data, list.id, withoutDone(all, hideDone), today, words, onWords,
    <HideDoneSwitch hide={hideDone} onHide={setHideDone} />, true)
  const emptyText = searching ? 'No tasks in this list match "' + words.trim() + '".'
    : filtered ? 'No tasks match these filters.'
    : hideDone && all.some((t) => t.done) ? 'Nothing left to do. Completed tasks are hidden.' : 'No tasks in this list yet.'
  const { extras, moveButtons } = data.settings
  const tools = (
    <>
      <div className="planned-tools list-search"><ListSearch words={words} onWords={onWords} onAdvanced={advanced} /></div>
      <ListTools key={list.id} list={{ ...list, layoutId: list.layoutId ?? undefined }} onRename={(n) => actions.renameList(list.id, n)}
        onDelete={() => { if (actions.deleteList(list.id)) go(routeHash({ app, view: home })) }}
        layouts={layouts(data)} onLayout={(id) => { actions.setListLayout(list.id, id) }}
        areas={extras ? liveAreas(data) : undefined} onArea={(a) => { actions.listArea(list.id, a) }}
        onSort={(s, reverse) => { actions.listSort(list.id, s, reverse) }}
        onColour={(c) => { actions.listColour(list.id, c) }} onShow={(s) => { actions.listShow(list.id, s) }} sorts={sorts}
        onSelect={() => go(routeHash({ app, view: 'list', id: list.id, params: { select: '1' } }))}
        onDuplicate={() => { const id = actions.duplicateList(list.id); if (id !== null) go(routeHash({ app, view: 'list', id })) }}
        onPrint={() => { window.print() }}
        onExport={() => { void exportList(list) }}>
        {filters}
      </ListTools>
      {notExported > 0 && <p role="alert">The file has the whole list, but not the text of {notExported === 1 ? '1 document' : notExported + ' documents'} of finished work, which could not be read. Connect to the internet and export it again to include it.</p>}
      {note}
    </>
  )
  return (
    <><ShareNote of={list.id} />
    <TaskView title={list.name} colour={listColour(list)} subtitle="" tasks={tasks} lists={lists} showList={false} today={today} selectedId={selectedId}
      emptyText={emptyText} onAdd={(title, repeat, when) => actions.addTask('list', list.id, title, repeat, when)} tools={tools}
      onMove={list.sort || filtered ? undefined : (id, direction) => { actions.move(id, direction) }}
      onOrder={list.sort || filtered ? undefined : (ids) => { actions.order(list.id, ids) }}
      moveButtons={moveButtons === true} plans={extras ? data.plans : undefined}
      onPriority={extras ? (id, priority) => { actions.save(id, { priority }) } : undefined}
      rowFacts={(t) => { const layout = taskLayout(data, t); return layout === null ? undefined : rowFacts(data, t, layout.id, today) }}
      grid={listShow(list) === 'grid' ? <SearchGrid data={data} tasks={tasks.filter((t) => !t.done)} layoutId={list.layoutId} onOpen={onOpen} onSave={actions.save} /> : undefined}
      onToggle={(id) => { actions.toggle(id) }} onImportant={(id) => { actions.important(id) }} onOpen={onOpen} /></>
  )
}
