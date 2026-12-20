import { useState, useEffect, useMemo, type CSSProperties, type JSX } from 'react'
import { usePlanner } from './usePlanner.ts'
import { plannerActions } from './actions.ts'
import { routeHash } from '../shared/router.ts'
import { exportJson, exportCsv } from './transfer.ts'
import { downloadText } from '../shared/download.ts'
import { newId } from '../shared/ids.ts'
import { liveLists, myDayTasks, importantTasks, plannedTasks, listTasks, searchTasks } from './views.ts'
import { liveAreas } from './focus.ts'
import { groupTasks, showPlanned, sortTasks, type TaskGroup } from './taskSort.ts'
import { askGemini } from '../shared/gemini.ts'
import { stepsPrompt, parseSteps } from './suggest.ts'
import { TopBar } from './TopBar.tsx'
import { Sidebar } from './Sidebar.tsx'
import { ListResizer, useListWidth } from './ListResizer.tsx'
import { TaskView } from './TaskView.tsx'
import { ListTools } from './ListTools.tsx'
import { SelectTasks } from './SelectTasks.tsx'
import { MyDayPicker } from './MyDayPicker.tsx'
import { PlannedTools, usePlannedChoice } from './PlannedTools.tsx'
import { DetailPanel } from './DetailPanel.tsx'
import { StepsEditor } from './StepsEditor.tsx'
import { FocusView } from './FocusView.tsx'
import { TransferView } from './TransferView.tsx'
import { SettingsView } from './SettingsView.tsx'
import { ClaudeCopy } from './ClaudeCopy.tsx'
import { AreasEditor } from './AreasEditor.tsx'
import { LayoutsEditor } from './LayoutsEditor.tsx'
import { BulkView } from './BulkView.tsx'
import { SummaryView } from './SummaryView.tsx'
import { GuideView } from './GuideView.tsx'
import { HowItWorksView } from './HowItWorksView.tsx'
import { ForAiView } from './ForAiView.tsx'
import { reminderIcs } from './ics.ts'
import type { Repeat, Task } from './types.ts'
import type { TextStore } from '../shared/storage.ts'
import type { Route } from '../shared/router.ts'
import { useDrawer } from '../shared/drawer.ts'
import type { FetchLike } from '../shared/driveStore.ts'
import type { BulkUndo } from './bulk.ts'
import { live } from '../shared/records.ts'
import { layouts, listLayout } from './layouts.ts'

export interface PlannerAppProps {
  store: TextStore
  route: Route
  appUrl: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null until Google Drive has been set up; Settings then hides its button. */
  onUseDrive: (() => void) | null
  geminiKey: string
  onGeminiKey: (key: string) => void
  go: (hash: string) => void
  fetchFn: FetchLike
}

export function PlannerApp(props: PlannerAppProps): JSX.Element {
  const { store, route, go } = props
  const api = usePlanner(store)
  const { data, today } = api
  const actions = useMemo(() => plannerActions(api.run, newId), [api.run])
  const [note, setNote] = useState('')
  const [suggesting, setSuggesting] = useState(false)
  const [bulkUndo, setBulkUndo] = useState<BulkUndo | null>(null)
  const [listWidth, setListWidth] = useListWidth()
  const [planned, setPlanned] = usePlannedChoice()
  const drawer = useDrawer(route, 'planner-menu')
  const query = route.params.q ?? ''
  const known = ['my-day', 'important', 'planned', 'list', 'focus', 'transfer', 'summary', 'settings', 'guide', 'how-it-works', 'for-ai', 'search', 'bulk']
  const view = known.includes(route.view) ? route.view : 'my-day'
  const lists = liveLists(data)
  const list = view === 'list' ? lists.find((l) => l.id === route.id) ?? null : null
  const taskId = route.params.task ?? null
  const task = live(data.tasks).find((t) => t.id === taskId) ?? null
  const current = view === 'list' ? 'list:' + (route.id ?? '') : view
  const open = (id: string) => go(routeHash({ app: 'planner', view, id: route.id, params: view === 'search' ? { q: query, task: id } : { task: id } }))
  const close = () => go(routeHash({ app: 'planner', view, id: route.id, params: view === 'search' ? { q: query } : {} }))
  const suggest = async (task: Task, wholeList: boolean) => {
    setSuggesting(true)
    try {
      const answer = await askGemini(props.fetchFn, props.geminiKey, stepsPrompt(task, data, wholeList))
      setNote('')
      actions.addSteps(task.id, parseSteps(answer))
    } catch (e) {
      setNote(e instanceof Error ? e.message : String(e))
    } finally {
      setSuggesting(false)
    }
  }
  const clearMessage = api.clearMessage
  useEffect(() => { clearMessage() }, [view, route.id, clearMessage])
  const search = (text: string) => { drawer.close(); go(routeHash({ app: 'planner', view: 'search', params: { q: text.trim() } })) }
  const rowHandlers = { onToggle: (id: string) => { actions.toggle(id) }, onImportant: (id: string) => { actions.important(id) }, onOpen: open }
  const taskView = (title: string, subtitle: string, tasks: Task[], showList: boolean, emptyText: string,
    onAdd: ((t: string, r: Repeat) => boolean) | null, tools?: JSX.Element, onMove?: (id: string, d: 'up' | 'down') => void, onOrder?: (ids: string[]) => void, groups?: TaskGroup[]) => (
    <TaskView title={title} subtitle={subtitle} tasks={tasks} lists={lists} showList={showList} today={today}
      selectedId={taskId} emptyText={emptyText} onAdd={onAdd} tools={tools} onMove={onMove} onOrder={onOrder} moveButtons={data.settings.moveButtons === true}
      plans={data.settings.extras ? data.plans : undefined} groups={groups} {...rowHandlers} />
  )
  const extras = data.settings.extras
  const plannedShown = showPlanned(plannedTasks(data), planned.show, today)
  const plannedGroups = planned.by === 'none' || (planned.by === 'plan' && !extras) ? undefined : groupTasks(plannedShown, planned.by, lists, data.plans)

  let content: JSX.Element
  if (view === 'important') content = taskView('Important', 'Tasks you starred, from every list.', importantTasks(data), true, 'Tasks you star appear here.', (t, r) => actions.addTask('important', null, t, r),
    undefined, undefined, (ids) => { actions.orderImportant(ids) })
  else if (view === 'planned') content = taskView('Planned', 'Tasks with a due date, soonest first.', plannedShown, true, planned.show === 'all' ? 'Tasks with a due date appear here.' : 'No tasks here. Choose All planned to see the rest.', (t, r) => actions.addTask('planned', null, t, r),
    <PlannedTools choice={planned} onChoice={setPlanned} today={today} extras={extras} />, undefined, undefined, plannedGroups)
  else if (view === 'list') content = list === null
    ? <section aria-labelledby="view-title"><h1 id="view-title">List not found</h1><p>This list no longer exists.</p></section>
    : route.params.select === '1' ? <SelectTasks key={list.id} list={list} tasks={sortTasks(listTasks(data, list.id), list.sort).filter((t) => !t.done)} lists={lists}
        onComplete={actions.completeTasks} onMove={actions.moveTasks} onDelete={actions.deleteTasks}
        onDone={() => go(routeHash({ app: 'planner', view: 'list', id: list.id }))} />
    : taskView(list.name, '', sortTasks(listTasks(data, list.id), list.sort), false, 'No tasks in this list yet.', (t, r) => actions.addTask('list', list.id, t, r),
        <ListTools key={list.id} list={{...list, layoutId: list.layoutId ?? undefined}} onRename={(n) => actions.renameList(list.id, n)}
          onDelete={() => { if (actions.deleteList(list.id)) go(routeHash({ app: 'planner', view: 'my-day' })) }}
          layouts={layouts(data)} onLayout={(id) => { actions.setListLayout(list.id, id) }}
          areas={data.settings.extras ? liveAreas(data) : undefined} onArea={(a) => { actions.listArea(list.id, a) }}
          onSort={(s) => { actions.listSort(list.id, s) }} onSelect={() => go(routeHash({ app: 'planner', view: 'list', id: list.id, params: { select: '1' } }))} />,
        list.sort ? undefined : (id, d) => { actions.move(id, d) }, list.sort ? undefined : (ids) => { actions.order(list.id, ids) })
  else if (view === 'focus') content = <FocusView data={data} today={today} onAddPlan={actions.addPlan} onFinish={(id) => { actions.finishPlan(id) }} onPlanDates={actions.planDates} {...rowHandlers} />
  else if (view === 'transfer') content = <TransferView appUrl={props.appUrl} defaultList={lists[0]?.name ?? 'Tasks'} onExportJson={() => downloadText(document, 'planner-backup-' + today + '.json', exportJson(data), 'application/json')} onExportCsv={() => downloadText(document, 'planner-tasks-' + today + '.csv', exportCsv(data), 'text/csv')} onRestore={actions.restore} onImport={actions.importRows} />
  else if (view === 'summary') content = <SummaryView data={data} today={today} />
  else if (view === 'settings') content = <SettingsView storeLabel={store.label} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser}
      onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} extras={data.settings.extras} onExtras={(on) => { actions.extras(on) }}
      moveButtons={data.settings.moveButtons === true} onMoveButtons={(on) => { actions.moveButtons(on) }}
      hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} claude={<ClaudeCopy store={store} data={data} />}
      layouts={<LayoutsEditor layouts={layouts(data)} extras={data.settings.extras} onAdd={actions.addLayout}
        onEdit={actions.editLayout} onDelete={(id) => { actions.deleteLayout(id) }} />}>
      <AreasEditor data={data} onAddArea={actions.addArea} onDeleteArea={(id) => { actions.deleteArea(id) }} onListArea={(l, a) => { actions.listArea(l, a) }}
        onArchiveArea={(id, on) => { actions.areaArchived(id, on) }} onRenameArea={actions.renameArea}
        onOrderAreas={(ids) => { actions.orderAreas(ids) }} moveButtons={data.settings.moveButtons === true} />
    </SettingsView>
  else if (view === 'search') content = taskView('Search', query.trim() === '' ? '' : 'Tasks matching "' + query.trim() + '".', searchTasks(data, query), true,
    query.trim() === '' ? 'Type in the search box to find a task.' : 'No tasks match your search.', null)
  else if (view === 'guide') content = <GuideView />
  else if (view === 'how-it-works') content = <HowItWorksView />
  else if (view === 'for-ai') content = <ForAiView appUrl={props.appUrl} />
  else if (view === 'bulk') content = <BulkView data={data} today={today} hasGeminiKey={props.geminiKey !== ''}
    ask={(prompt) => askGemini(props.fetchFn, props.geminiKey, prompt)} onApply={(items) => actions.bulk(items, setBulkUndo)}
    onUndo={() => { if (bulkUndo === null || !actions.undoBulk(bulkUndo)) return false; setBulkUndo(null); return true }}
    canUndo={bulkUndo !== null} />
  else content = taskView('My Day', 'Tasks due today.', myDayTasks(data, today), true,
    'Nothing due today. Add a task here, or give a task today\'s due date. New here? The Guide in the menu shows how Planner works.', (t, r) => actions.addTask('my-day', null, t, r),
    <MyDayPicker data={data} today={today} onAdd={(id) => actions.save(id, { due: today })} />)

  const messages = (
    <>
      {api.message !== '' && <p role="alert" className="message">{api.message} <button type="button" onClick={api.clearMessage}>Dismiss</button></p>}
      {api.saveState === 'failed' && <p role="alert" className="message">Your last change could not be saved. Check where your tasks are saved in Settings.</p>}
      {note !== '' && <p role="status" className="message">{note} <button type="button" onClick={() => setNote('')}>Dismiss</button></p>}
    </>
  )
  return (
    <div className={drawer.open ? 'planner menu-open' : 'planner'} style={{ '--list-width': listWidth + 'px' } as CSSProperties}>
      <TopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} query={query} onSearch={search} onRefresh={api.refresh} />
      <div className="planner-body">
      <Sidebar data={data} today={today} current={current} onAddList={actions.addList} onPick={drawer.close}
        onOrderLists={(ids) => { actions.orderLists(ids) }} onDropTask={(taskId, listId) => { actions.save(taskId, { listId }) }} />
      <ListResizer width={listWidth} onChange={setListWidth} />
      {drawer.open && <div className="backdrop" aria-hidden="true" onClick={drawer.dismiss} />}
      <main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>
        {task === null && messages}
        {api.loaded ? content : <p role="status">Loading your tasks…</p>}
      </main>
      {task !== null && (
        <>
          <DetailPanel key={task.id} task={task} lists={lists} plans={data.plans} extras={data.settings.extras} inert={drawer.open}
            layouts={layouts(data)} layoutId={listLayout(data, task.listId)?.id ?? null}
            onSave={(c) => actions.save(task.id, c)}
            onDelete={() => { if (actions.remove(task.id)) close() }} onClose={() => { clearMessage(); close() }} onReminderFile={(c) => {
              const ics = reminderIcs({ ...task, title: (c.title ?? task.title).trim(), notes: c.notes ?? task.notes, due: c.due ?? null, remind: c.remind ?? null,
                repeat: c.repeat ?? task.repeat, repeatRule: c.repeatRule }, new Date())
              if (ics) downloadText(document, 'planner-reminder.ics', ics, 'text/calendar')
            }}>
            {messages}
            <StepsEditor task={task} onAdd={(t) => actions.addStep(task.id, t)} onToggle={(s) => { actions.toggleStep(task.id, s) }}
              onDelete={(s) => { actions.deleteStep(task.id, s) }} onMove={data.settings.moveButtons === true ? (s, d) => { actions.moveStep(task.id, s, d) } : undefined}
              onOrder={(ids) => { actions.orderSteps(task.id, ids) }} onSuggest={props.geminiKey === '' ? null : (wholeList) => suggest(task, wholeList)} suggesting={suggesting} />
          </DetailPanel>
        </>
      )}
      </div>
    </div>
  )
}
