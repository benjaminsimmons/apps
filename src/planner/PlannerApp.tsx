import { AcceptShareView } from '../shared/AcceptShareView.tsx'
import { ChangesPage } from '../shared/ChangesPage.tsx'
import { ShareProvider } from '../shared/ShareContext.tsx'
import { SharePanel } from '../shared/SharePanel.tsx'
import type { SharingApi } from '../shared/sharing.ts'
import { SHARE_LISTS } from './shareLists.ts'
import { useState, useEffect, useMemo, useRef, type CSSProperties, type JSX, type ReactNode } from 'react'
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
import { withFinished } from './finishedWork.ts'
import { useFinishedWork } from './useFinishedWork.ts'
import type { Task } from './types.ts'
import type { AddNew } from './addWords.ts'
import type { TextStore } from '../shared/storage.ts'
import type { Route } from '../shared/router.ts'
import { useDrawer } from '../shared/drawer.ts'
import { useStoredFlag } from '../shared/storedFlag.ts'
import { cloudStore, loadCloud, saveCloud, type CloudCopySettings, type CloudRead } from './cloudCopy.ts'
import type { FetchLike } from '../shared/driveStore.ts'
import type { BulkUndo } from './bulk.ts'
import { live } from '../shared/records.ts'
import { openInBuilder, plannerOnly } from './plannerOnly.ts'
import { SEARCH_PLACE, withoutDone } from './hideDone.ts'
import { HideDoneSwitch, useHideDone } from './HideDoneSwitch.tsx'
import { ReminderAlerts } from './ReminderAlerts.tsx'
import { useWaitingNotice } from './waitingNotice.ts'
import { PartsContext, type AppParts, type PartsPageProps } from './appParts.ts'
import { keptParams, readStart, startGroups, startParams } from './searchStart.ts'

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
  /** What App Builder adds, which then shows in place of Planner's own menu and pages; left out for Planner. */
  parts?: AppParts
  /** Sharing with other people through Google Drive; null or not given when the tasks are not saved in Drive. */
  sharing?: SharingApi | null
}

/** Planner's pages. App Builder shows those it `shares`, and its own. */
const PAGES = ['my-day', 'important', 'planned', 'list', 'focus', 'transfer', 'summary', 'settings', 'guide', 'how-it-works', 'for-ai', 'search', 'advanced-search', 'bulk', 'waiting', 'accept', 'changes']

/** Where this browser remembers that Planner's menu on the left is hidden on a computer. */
export const PANEL_HIDDEN_KEY = 'planner-panel-hidden'

export function PlannerApp(props: PlannerAppProps): JSX.Element {
  const { store, route, go, parts } = props
  const app = parts?.app ?? 'planner'
  // The Claude cloud session's copy, read from GitHub when Settings has its repository and token.
  const [cloud, setCloud] = useState<CloudCopySettings | null>(() => loadCloud(window.localStorage))
  const onCloud = (settings: CloudCopySettings | null) => { saveCloud(window.localStorage, settings); setCloud(settings) }
  // Not read while the tasks are kept in this browser only. An answer counts only for the settings it was asked with.
  const reading = store.kind === 'browser' ? null : cloud
  const [lastRead, setLastRead] = useState<{ from: CloudCopySettings | null; read: CloudRead } | null>(null)
  const cloudRead = reading !== null && lastRead?.from === reading ? lastRead.read : null
  const planStore = useMemo(() => cloudStore(store, reading, props.fetchFn, (read) => setLastRead({ from: reading, read })), [store, reading, props.fetchFn])
  const api = usePlanner(planStore, undefined, app === 'planner' ? props.sharing : null)
  const { data, today } = api
  // What the day pages, Summary and Focus plans show: Planner leaves out the development areas, App Builder nothing.
  const shown = useMemo(() => (app === 'planner' ? plannerOnly(data) : data), [app, data])
  useFinishedWork(store, api.loaded, data, api.message, api.run)
  const actions = useMemo(() => plannerActions(api.run, newId), [api.run])
  // "Planner: notify me when something new is waiting for me, while Planner is open".
  useWaitingNotice(data, api.loaded)
  const [note, setNote] = useState('')
  const [bulkUndo, setBulkUndo] = useState<BulkUndo | null>(null)
  const [listWidth, setListWidth] = useListWidth()
  const drawer = useDrawer(route, 'planner-menu')
  const [panelHidden, setPanelHidden] = useStoredFlag(PANEL_HIDDEN_KEY)
  const [searchHidesDone, setSearchHidesDone] = useHideDone(SEARCH_PLACE)
  const toggled = useRef(false)
  // After Hide menu or Show menu, the other button takes the focus, so the keyboard is not lost.
  useEffect(() => {
    if (!toggled.current) return
    toggled.current = false
    document.querySelector<HTMLElement>(panelHidden ? 'button.panel-show' : 'button.panel-hide')?.focus()
  }, [panelHidden])
  const hidePanel = (hidden: boolean) => { toggled.current = true; setPanelHidden(hidden) }
  const query = route.params.q ?? ''
  const known = parts === undefined ? PAGES : [...Object.keys(parts.pages), ...parts.shares]
  const view = known.includes(route.view) ? route.view : parts?.home ?? 'my-day'
  const lists = liveLists(data)
  const taskId = route.params.task ?? null
  const task = live(data.tasks).find((t) => t.id === taskId) ?? null
  const current = view === 'list' ? 'list:' + (route.id ?? '') : view
  const open = (id: string) => go(routeHash({ app, view, id: route.id, params: { ...keptParams(view, route.params), task: id } }))
  const close = () => go(routeHash({ app, view, id: route.id, params: keptParams(view, route.params) }))
  const advanced = (text: string) => { drawer.close(); go(routeHash({ app, view: 'advanced-search', params: startParams({ words: text, listIds: [] }) })) }
  const clearMessage = api.clearMessage
  useEffect(() => { clearMessage() }, [view, route.id, clearMessage])
  const search = (text: string) => { drawer.close(); go(routeHash({ app, view: 'search', params: { q: text.trim() } })) }
  const rowHandlers = { onToggle: (id: string) => { actions.toggle(id) }, onImportant: (id: string) => { actions.important(id) }, onOpen: open }
  const taskView = (title: string, subtitle: string, tasks: Task[], emptyText: string,
    onAdd: AddNew | null, tools?: JSX.Element, onOrder?: (ids: string[]) => void) => (
    <TaskView title={title} subtitle={subtitle} tasks={tasks} lists={lists} showList={true} today={today}
      selectedId={taskId} emptyText={emptyText} onAdd={onAdd} tools={tools} onOrder={onOrder}
      plans={data.settings.extras ? data.plans : undefined} dragTasks={data.settings.extras} {...rowHandlers} />
  )

  let content: ReactNode
  const pageProps: PartsPageProps = { data, store, actions, route, go, onOpen: open, canUseFolder: props.canUseFolder, onUseBrowser: props.onUseBrowser,
    onUseFolder: props.onUseFolder, onUseDrive: props.onUseDrive, geminiKey: props.geminiKey, onGeminiKey: props.onGeminiKey }
  if (parts !== undefined && Object.hasOwn(parts.pages, view)) content = parts.pages[view](pageProps)
  else if (view === 'important') content = taskView('Important', 'Tasks you starred, from every list.', importantTasks(shown), 'Tasks you star appear here.', (t, r, w) => actions.addTask('important', null, t, r, w),
    undefined, (ids) => { actions.orderImportant([...ids, ...importantTasks(data).map((t) => t.id).filter((id) => !ids.includes(id))]) })
  else if (view === 'planned') content = <PlannedPage data={shown} today={today} selectedId={taskId} actions={actions} onOpen={open} />
  else if (view === 'list') content = <ListPage data={data} today={today} listId={route.id} selecting={route.params.select === '1'} selectedId={taskId} actions={actions} go={go} onOpen={open} withDocuments={(file) => withFinished(store, file)} />
  else if (view === 'focus') content = <FocusView data={shown} today={today} openElsewhere={parts === undefined ? (id) => openInBuilder(data, id) : undefined} onAddPlan={actions.addPlan} onFinish={(id) => { actions.finishPlan(id) }} onPlanDates={actions.planDates} onPlanDetails={actions.planDetails} onReopen={(id) => { actions.reopenPlan(id) }} planTools={parts && ((plan) => <parts.PlanTools plan={plan} data={data} actions={actions} />)} {...rowHandlers} />
  else if (view === 'transfer') content = <TransferView appUrl={props.appUrl} defaultList={(liveLists(shown)[0] ?? lists[0])?.name ?? 'Tasks'} onExportJson={async () => {
    const full = await withFinished(store, data)
    downloadText(document, 'planner-backup-' + today + '.json', exportJson(full.data), 'application/json')
    return full.missing
  }} onExportCsv={() => downloadText(document, 'planner-tasks-' + today + '.csv', exportCsv(data), 'text/csv')} onRestore={actions.restore} onImport={actions.importRows} />
  else if (view === 'summary') content = <SummaryView data={shown} today={today} />
  else if (view === 'settings') content = <SettingsPage data={data} store={store} actions={actions} cloud={cloud} cloudRead={cloudRead} onCloud={store.kind === 'browser' && cloud === null ? undefined : onCloud} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser}
    onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} geminiKey={props.geminiKey} onGeminiKey={props.onGeminiKey} section={route.id} copyMerge={api.copyMerge}
    sharePanel={<SharePanel appName="Planner" share={api.share} syncedAt={api.syncedAt} onSyncNow={api.syncNow} />} />
  else if (view === 'accept') content = <AcceptShareView appName="Planner" share={api.share} fileId={route.params.file ?? ''} from={route.params.from ?? ''}
    onAccepted={() => { api.syncNow(); go('#/planner/settings') }} />
  else if (view === 'changes') content = <ChangesPage app={SHARE_LISTS} share={api.share} />
  else if (view === 'search') {
    const found = searchTasks(data, query)
    const emptyText = query.trim() === '' ? 'Type in the search box to find a task.'
      : searchHidesDone && found.length > 0 ? 'No tasks still to do match your search. Completed tasks are hidden.' : 'No tasks match your search.'
    content = taskView('Search', query.trim() === '' ? '' : 'Tasks matching "' + query.trim() + '".', withoutDone(found, searchHidesDone), emptyText, null,
      <><p><a href={routeHash({ app, view: 'advanced-search', params: startParams({ words: query, listIds: [] }) })}>Advanced search</a>: find tasks by any field, and save the search.</p>
        <HideDoneSwitch hide={searchHidesDone} onHide={setSearchHidesDone} /></>)
  }
  else if (view === 'advanced-search') content = <AdvancedSearchView key={'start:' + (route.params.q ?? '') + '|' + (route.params.lists ?? '')}
    start={startGroups(readStart(route.params, data), newId)} data={data} actions={actions} newId={newId} onOpen={open} onSave={actions.save}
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
  else content = taskView('My Day', 'Tasks due today.', myDayTasks(shown, today),
    'Nothing due today. Add a task here, or give a task today\'s due date. New here? The Guide in the menu shows how Planner works.', (t, r, w) => actions.addTask('my-day', null, t, r, w),
    <MyDayPicker data={shown} today={today} onAdd={(id) => actions.save(id, { due: today })} />)

  const messages = (
    <>
      {api.message !== '' && <p role="alert" className="message">{api.message} <button type="button" onClick={api.clearMessage}>Dismiss</button></p>}
      {api.saveState === 'failed' && <p role="alert" className="message">Your last change could not be saved. Check where your tasks are saved in Settings.</p>}
      {cloudRead?.refused === true && !(app === 'planner' && view === 'settings') && <p role="alert" className="message">Claude's changes from the cloud are not coming in. {cloudRead.message} <a href={routeHash({ app: 'planner', view: 'settings' })}>Open Settings</a></p>}
      {note !== '' && <p role="status" className="message">{note} <button type="button" onClick={() => setNote('')}>Dismiss</button></p>}
    </>
  )
  const Menu = parts?.Menu ?? Sidebar
  return (
    <PartsContext.Provider value={parts ?? null}>
    <ShareProvider app={app} share={api.share}>
    <div className={'planner' + (drawer.open ? ' menu-open' : '') + (panelHidden ? ' panel-hidden' : '')} style={{ '--list-width': listWidth + 'px' } as CSSProperties}>
      <TopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} query={query} onSearch={search} onAdvanced={advanced} onRefresh={api.refresh} />
      <ReminderAlerts data={data} loaded={api.loaded} onOpen={open} />
      <div className="planner-body">
      <Menu data={data} today={today} current={current} onAddList={actions.addList} onPick={drawer.close}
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
    </ShareProvider>
    </PartsContext.Provider>
  )
}
