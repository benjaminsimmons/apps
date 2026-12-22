# planner PlannerApp.tsx

**File:** `src/planner/PlannerApp.tsx`
**Tests:** `tests/planner-PlannerApp.test.tsx`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/actions.ts`, `src/planner/planActions.ts`, `src/shared/router.ts`, `src/planner/transfer.ts`, `src/shared/download.ts`, `src/shared/ids.ts`, `src/planner/views.ts`, `src/shared/gemini.ts`, `src/planner/TopBar.tsx`, `src/planner/Sidebar.tsx`, `src/planner/ListResizer.tsx`, `src/planner/TaskView.tsx`, `src/planner/ListPage.tsx`, `src/planner/MyDayPicker.tsx`, `src/planner/PlannedPage.tsx`, `src/planner/TaskPanel.tsx`, `src/planner/FocusView.tsx`, `src/planner/TransferView.tsx`, `src/planner/SettingsPage.tsx`, `src/planner/BulkView.tsx`, `src/planner/SummaryView.tsx`, `src/planner/GuideView.tsx`, `src/planner/HowItWorksView.tsx`, `src/planner/ForAiView.tsx`, `src/planner/types.ts`, `src/shared/storage.ts`, `src/shared/drawer.ts`, `src/shared/driveStore.ts`, `src/planner/bulk.ts`, `src/shared/records.ts`, `src/planner/AdvancedSearchView.tsx`, `src/shared/storedFlag.ts`, `src/planner/WaitingPage.tsx`

## Purpose
The Planner app: the top bar, the menu, the page named in the web address, messages, and the open task's pop-up,
laid out as in `spec/design/DESIGN.md` (Layout: Planner). It also keeps whether the phone menu is open.
It joins the other Planner files together and holds no rules of its own. A page with its own wiring has its own file:
`ListPage.tsx`, `PlannedPage.tsx`, `SettingsPage.tsx` and `TaskPanel.tsx`.

## Interface
```ts
import type { JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { Route } from '../shared/router.ts'
import type { FetchLike } from '../shared/driveStore.ts'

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
  onGeminiKey: (key: string, keep?: boolean) => void  // keep false: this visit only
  go: (hash: string) => void
  fetchFn: FetchLike
}

export function PlannerApp(props: PlannerAppProps): JSX.Element
```

## Rules
- **layout**: a `<div>` whose className is `planner`, plus ` menu-open` while the menu is open. It holds `TopBar`, then `<div className="planner-body">` with `Sidebar`, `ListResizer`, the backdrop while the menu is open, `<main id="main" className="planner-main" tabIndex={-1}>`, and `TaskPanel`.
- **list-width**: the outer `div` has the style `--list-width`, from `useListWidth()`, so the stylesheet can size the list panel.
- **menu**: the menu's state is `useDrawer(route, 'planner-menu')`. The top bar toggles it, a menu link or a search closes it, the backdrop dismisses it, and `main` and the pop-up are `inert` while it is open.
- **loading**: until `api.loaded` is true, `main` shows only `<p role="status">` reading `Loading your tasks…`.
- **pages**: the page is `route.view`, or `my-day` when it is empty or unknown. Important, Search and My Day are a `TaskView` made here; every other page is its own file.
- **search**: the query is `route.params.q`. The search box keeps the keyboard focus, so `TopBar` has no `key`. Searching goes to the `search` page; its tasks cannot be added to.
- **search-select** ("Combine filter, search and select to do bulk    Moves"): `AdvancedSearchView` gets `select` with the live lists, today, the open plans when the extras are on, and `completeTasks`, `moveTasks`, `deleteTasks` and `editTasks`.
- **my-day**: the tasks due today, with `MyDayPicker`, which gives the task picked today's due date.
- **important-order**: only the Important page gives `onOrder`, calling `actions.orderImportant(ids)`, so starred tasks can be dragged into their own order.
- **menu-drag**: `Sidebar` gets `onOrderLists`, so lists can be dragged into order, and `onDropTask`, so a task dragged onto a list moves there, and `onDropPlan` as `(taskId, planId) => { actions.save(taskId, { focusId: planId }) }`, so a task dragged onto the Focus plan at the top of the menu joins it ("Planner: drag tasks into a Focus plan").
- **messages**: the page's messages are `api.message` (an alert with Dismiss), the save failure, and the note from `TaskPanel` (a status with Dismiss).
- **messages-in-panel**: the messages are in `main`, or in `TaskPanel` while a task is open, so a Gemini error is not hidden behind the pop-up.
- **page-change**: an effect on `view` and `route.id` calls `api.clearMessage()`, so a message never follows you to another page. Closing a task clears it too.
- **open-task**: the open task is the live task whose id is `route.params.task`. Opening and closing one keep the page and, on Search, the query.
- **downloads**: `Download backup` saves `planner-backup-<today>.json` and `Download spreadsheet (CSV)` saves `planner-tasks-<today>.csv`.
- **bulk**: `onApply` is `actions.bulk(items, setBulkUndo)`. Undo uses the kept `bulkUndo`, then forgets it, so one Undo reverses the last bulk change only.
- **sprint-mode** ("Have a sprint planning mode"): `Sidebar` gets `onLeavePlan={(taskId) => { actions.save(taskId, { focusId: null }) }}`, and every `taskView` passes `dragTasks={data.settings.extras}`, so My Day, Important and search results can be dragged onto a plan.
- **grid-edit** ("Grid view should allow in place editing of data"): AdvancedSearchView gets `onSave={actions.save}`.
- **hide-menu** ("Grid view fills the page from the left, and the left panel can collapse"): `PANEL_HIDDEN_KEY` is `planner-panel-hidden`; `useStoredFlag(PANEL_HIDDEN_KEY)` holds whether the menu is hidden. While hidden the outer div has class `panel-hidden` and main starts with a secondary button "Show menu", class `panel-show`, `aria-controls="planner-menu"` and `aria-expanded="false"`. Sidebar gets `onHide`. After either button the other one takes the focus.
- **waiting** ("Show what Claude is waiting for me to review and approve"): the view `waiting` is known, and shows `WaitingPage` with `onOpen`, `onApprove={actions.approve}` and `onAskForChanges={actions.askForChanges}`.
- **settings-section** ("Planner: show a notice outside Settings when Claude has proposed a change"): the Settings page gets `section={route.id}`, so `#/planner/settings/proposals` opens it at the proposed changes.

## Out of scope
What each page looks like, and any rule about tasks: those are in the other Planner files.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, useEffect, useMemo, useRef, type CSSProperties, type JSX } from 'react'
import { usePlanner } from './usePlanner.ts'
import { plannerActions } from './actions.ts'
import { routeHash } from '../shared/router.ts'
import { exportJson, exportCsv } from './transfer.ts'
import { downloadText } from '../shared/download.ts'
import { newId } from '../shared/ids.ts'
import { liveLists, myDayTasks, importantTasks, searchTasks } from './views.ts'
import { askGemini } from '../shared/gemini.ts'
import { TopBar } from './TopBar.tsx'
import { Sidebar } from './Sidebar.tsx'
import { ListResizer, useListWidth } from './ListResizer.tsx'
import { TaskView } from './TaskView.tsx'
import { ListPage } from './ListPage.tsx'
import { MyDayPicker } from './MyDayPicker.tsx'
import { PlannedPage } from './PlannedPage.tsx'
import { TaskPanel } from './TaskPanel.tsx'
import { FocusView } from './FocusView.tsx'
import { TransferView } from './TransferView.tsx'
import { SettingsPage } from './SettingsPage.tsx'
import { BulkView } from './BulkView.tsx'
import { SummaryView } from './SummaryView.tsx'
import { GuideView } from './GuideView.tsx'
import { HowItWorksView } from './HowItWorksView.tsx'
import { ForAiView } from './ForAiView.tsx'
import { AdvancedSearchView } from './AdvancedSearchView.tsx'
import { WaitingPage } from './WaitingPage.tsx'
import type { Repeat, Task } from './types.ts'
import type { TextStore } from '../shared/storage.ts'
import type { Route } from '../shared/router.ts'
import { useDrawer } from '../shared/drawer.ts'
import { useStoredFlag } from '../shared/storedFlag.ts'
import type { FetchLike } from '../shared/driveStore.ts'
import type { BulkUndo } from './bulk.ts'
import { live } from '../shared/records.ts'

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
  onGeminiKey: (key: string, keep?: boolean) => void
  go: (hash: string) => void
  fetchFn: FetchLike
}

/** Where this browser remembers that Planner's menu on the left is hidden on a computer. */
export const PANEL_HIDDEN_KEY = 'planner-panel-hidden'

export function PlannerApp(props: PlannerAppProps): JSX.Element {
  const { store, route, go } = props
  const api = usePlanner(store)
  const { data, today } = api
  const actions = useMemo(() => plannerActions(api.run, newId), [api.run])
  const [note, setNote] = useState('')
  const [bulkUndo, setBulkUndo] = useState<BulkUndo | null>(null)
  const [listWidth, setListWidth] = useListWidth()
  const drawer = useDrawer(route, 'planner-menu')
  const [panelHidden, setPanelHidden] = useStoredFlag(PANEL_HIDDEN_KEY)
  const toggled = useRef(false)
  // After Hide menu or Show menu, the other button takes the focus, so the keyboard is not lost.
  useEffect(() => {
    if (!toggled.current) return
    toggled.current = false
    document.querySelector<HTMLElement>(panelHidden ? 'button.panel-show' : 'button.panel-hide')?.focus()
  }, [panelHidden])
  const hidePanel = (hidden: boolean) => { toggled.current = true; setPanelHidden(hidden) }
  const query = route.params.q ?? ''
  const known = ['my-day', 'important', 'planned', 'list', 'focus', 'transfer', 'summary', 'settings', 'guide', 'how-it-works', 'for-ai', 'search', 'advanced-search', 'bulk', 'waiting']
  const view = known.includes(route.view) ? route.view : 'my-day'
  const lists = liveLists(data)
  const taskId = route.params.task ?? null
  const task = live(data.tasks).find((t) => t.id === taskId) ?? null
  const current = view === 'list' ? 'list:' + (route.id ?? '') : view
  const open = (id: string) => go(routeHash({ app: 'planner', view, id: route.id, params: view === 'search' ? { q: query, task: id } : { task: id } }))
  const close = () => go(routeHash({ app: 'planner', view, id: route.id, params: view === 'search' ? { q: query } : {} }))
  const clearMessage = api.clearMessage
  useEffect(() => { clearMessage() }, [view, route.id, clearMessage])
  const search = (text: string) => { drawer.close(); go(routeHash({ app: 'planner', view: 'search', params: { q: text.trim() } })) }
  const rowHandlers = { onToggle: (id: string) => { actions.toggle(id) }, onImportant: (id: string) => { actions.important(id) }, onOpen: open }
  const taskView = (title: string, subtitle: string, tasks: Task[], emptyText: string,
    onAdd: ((t: string, r: Repeat) => boolean) | null, tools?: JSX.Element, onOrder?: (ids: string[]) => void) => (
    <TaskView title={title} subtitle={subtitle} tasks={tasks} lists={lists} showList={true} today={today}
      selectedId={taskId} emptyText={emptyText} onAdd={onAdd} tools={tools} onOrder={onOrder}
      plans={data.settings.extras ? data.plans : undefined} dragTasks={data.settings.extras} {...rowHandlers} />
  )

  let content: JSX.Element
  if (view === 'important') content = taskView('Important', 'Tasks you starred, from every list.', importantTasks(data), 'Tasks you star appear here.', (t, r) => actions.addTask('important', null, t, r),
    undefined, (ids) => { actions.orderImportant(ids) })
  else if (view === 'planned') content = <PlannedPage data={data} today={today} selectedId={taskId} actions={actions} onOpen={open} />
  else if (view === 'list') content = <ListPage data={data} today={today} listId={route.id} selecting={route.params.select === '1'} selectedId={taskId} actions={actions} go={go} onOpen={open} />
  else if (view === 'focus') content = <FocusView data={data} today={today} onAddPlan={actions.addPlan} onFinish={(id) => { actions.finishPlan(id) }} onPlanDates={actions.planDates} onPlanDetails={actions.planDetails} onReopen={(id) => { actions.reopenPlan(id) }} {...rowHandlers} />
  else if (view === 'transfer') content = <TransferView appUrl={props.appUrl} defaultList={lists[0]?.name ?? 'Tasks'} onExportJson={() => downloadText(document, 'planner-backup-' + today + '.json', exportJson(data), 'application/json')} onExportCsv={() => downloadText(document, 'planner-tasks-' + today + '.csv', exportCsv(data), 'text/csv')} onRestore={actions.restore} onImport={actions.importRows} />
  else if (view === 'summary') content = <SummaryView data={data} today={today} />
  else if (view === 'settings') content = <SettingsPage data={data} store={store} actions={actions} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser}
    onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} geminiKey={props.geminiKey} onGeminiKey={props.onGeminiKey} section={route.id} />
  else if (view === 'search') content = taskView('Search', query.trim() === '' ? '' : 'Tasks matching "' + query.trim() + '".', searchTasks(data, query),
    query.trim() === '' ? 'Type in the search box to find a task.' : 'No tasks match your search.', null,
    <p><a href={routeHash({ app: 'planner', view: 'advanced-search' })}>Advanced search</a>: find tasks by any field, and save the search.</p>)
  else if (view === 'advanced-search') content = <AdvancedSearchView data={data} actions={actions} newId={newId} onOpen={open} onSave={actions.save}
    select={{ lists, today, plans: data.settings.extras ? data.plans.filter((p) => !p.finished && p.deleted !== true) : undefined,
      onComplete: actions.completeTasks, onMove: actions.moveTasks, onDelete: actions.deleteTasks, onChange: actions.editTasks }}
    renderList={(tasks) => taskView('Search results', tasks.length === 1 ? '1 task found.' : tasks.length + ' tasks found.', tasks, 'No tasks match this search.', null)} />
  else if (view === 'waiting') content = <WaitingPage data={data} onOpen={open} onApprove={actions.approve} onAskForChanges={actions.askForChanges} />
  else if (view === 'guide') content = <GuideView />
  else if (view === 'how-it-works') content = <HowItWorksView />
  else if (view === 'for-ai') content = <ForAiView appUrl={props.appUrl} />
  else if (view === 'bulk') content = <BulkView data={data} today={today} hasGeminiKey={props.geminiKey !== ''}
    ask={(prompt) => askGemini(props.fetchFn, props.geminiKey, prompt)} onApply={(items) => actions.bulk(items, setBulkUndo)}
    onUndo={() => { if (bulkUndo === null || !actions.undoBulk(bulkUndo)) return false; setBulkUndo(null); return true }}
    canUndo={bulkUndo !== null} />
  else content = taskView('My Day', 'Tasks due today.', myDayTasks(data, today),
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
    <div className={'planner' + (drawer.open ? ' menu-open' : '') + (panelHidden ? ' panel-hidden' : '')} style={{ '--list-width': listWidth + 'px' } as CSSProperties}>
      <TopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} query={query} onSearch={search} onRefresh={api.refresh} />
      <div className="planner-body">
      <Sidebar data={data} today={today} current={current} onAddList={actions.addList} onPick={drawer.close}
        onOrderLists={(ids) => { actions.orderLists(ids) }} onDropTask={(taskId, listId) => { actions.save(taskId, { listId }) }}
        onDropPlan={(taskId, planId) => { actions.save(taskId, { focusId: planId }) }} onLeavePlan={(taskId) => { actions.save(taskId, { focusId: null }) }}
        onHide={() => { hidePanel(true) }} />
      <ListResizer width={listWidth} onChange={setListWidth} />
      {drawer.open && <div className="backdrop" aria-hidden="true" onClick={drawer.dismiss} />}
      <main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>
        {panelHidden && <button type="button" className="panel-show secondary" aria-controls="planner-menu" aria-expanded="false" onClick={() => { hidePanel(false) }}>Show menu</button>}
        {task === null && messages}
        {api.loaded ? content : <p role="status">Loading your tasks…</p>}
      </main>
      <TaskPanel task={task} data={data} actions={actions} inert={drawer.open} geminiKey={props.geminiKey} fetchFn={props.fetchFn}
        onNote={setNote} onClose={() => { clearMessage(); close() }}>
        {messages}
      </TaskPanel>
      </div>
    </div>
  )
}
```
