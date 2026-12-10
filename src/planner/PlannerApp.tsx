import { useMemo, useState } from 'react'
import type { JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { Route } from '../shared/router.ts'
import type { FetchLike } from '../shared/driveStore.ts'
import { usePlanner } from './usePlanner.ts'
import { plannerActions } from './actions.ts'
import { newId } from '../shared/ids.ts'
import { liveLists, myDayTasks, importantTasks, plannedTasks, listTasks } from './views.ts'
import { routeHash } from '../shared/router.ts'
import { exportJson, exportCsv } from './transfer.ts'
import { downloadText } from '../shared/download.ts'
import { askGemini } from '../shared/gemini.ts'
import { stepsPrompt, parseSteps } from './suggest.ts'
import { reminderIcs } from './ics.ts'
import type { Task } from './types.ts'
import { Sidebar } from './Sidebar.tsx'
import { TaskView } from './TaskView.tsx'
import { ListTools } from './ListTools.tsx'
import { FocusView } from './FocusView.tsx'
import { TransferView } from './TransferView.tsx'
import { SummaryView } from './SummaryView.tsx'
import { SettingsView } from './SettingsView.tsx'
import { AreasEditor } from './AreasEditor.tsx'
import { GuideView } from './GuideView.tsx'
import { HowItWorksView } from './HowItWorksView.tsx'
import { ForAiView } from './ForAiView.tsx'
import { DetailPanel } from './DetailPanel.tsx'
import { StepsEditor } from './StepsEditor.tsx'

export interface PlannerAppProps {
  store: TextStore
  route: Route
  appUrl: string
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  onUseDrive: () => void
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
  const known = ['my-day', 'important', 'planned', 'list', 'focus', 'transfer', 'summary', 'settings', 'guide', 'how-it-works', 'for-ai']
  const view = known.includes(route.view) ? route.view : 'my-day'
  const lists = liveLists(data)
  const list = view === 'list' ? lists.find((l) => l.id === route.id) ?? null : null
  const taskId = route.params.task ?? null
  const task = data.tasks.find((t) => t.id === taskId && !t.deleted) ?? null
  const current = view === 'list' ? 'list:' + (route.id ?? '') : view
  const open = (id: string) => go(routeHash({ app: 'planner', view, id: route.id, params: { task: id } }))
  const close = () => go(routeHash({ app: 'planner', view, id: route.id }))
  const rowHandlers = { onToggle: (id: string) => { actions.toggle(id) }, onImportant: (id: string) => { actions.important(id) }, onOpen: open }
  const taskView = (title: string, subtitle: string, tasks: Task[], showList: boolean, emptyText: string,
    onAdd: ((t: string) => boolean) | null, tools?: JSX.Element) => (
    <TaskView title={title} subtitle={subtitle} tasks={tasks} lists={lists} showList={showList} today={today}
      selectedId={taskId} emptyText={emptyText} onAdd={onAdd} tools={tools} {...rowHandlers} />
  )

  const suggest = async (task: Task) => {
    if (props.geminiKey === '') return
    setSuggesting(true)
    try {
      const answer = await askGemini(props.fetchFn, props.geminiKey, stepsPrompt(task))
      const titles = parseSteps(answer)
      actions.addSteps(task.id, titles)
      setNote('')
    } catch (error) {
      if (error instanceof Error) {
        setNote(error.message)
      }
    } finally {
      setSuggesting(false)
    }
  }

  let content: JSX.Element
  if (view === 'important') content = taskView('Important', '', importantTasks(data), true, 'Tasks you star appear here.', (t) => actions.addTask('important', null, t))
  else if (view === 'planned') content = taskView('Planned', 'Tasks with a due date, soonest first.', plannedTasks(data), true, 'Tasks with a due date appear here.', (t) => actions.addTask('planned', null, t))
  else if (view === 'list') content = list === null
    ? <section aria-labelledby="view-title"><h1 id="view-title">List not found</h1><p>This list no longer exists.</p></section>
    : taskView(list.name, '', listTasks(data, list.id), false, 'No tasks in this list yet.', (t) => actions.addTask('list', list.id, t),
        <ListTools key={list.id} list={list} onRename={(n: string) => actions.renameList(list.id, n)}
          onDelete={() => { if (actions.deleteList(list.id)) go(routeHash({ app: 'planner', view: 'my-day' })) }} />)
  else if (view === 'focus') content = <FocusView data={data} today={today} onAddPlan={actions.addPlan} onFinish={(id: string) => { actions.finishPlan(id) }} {...rowHandlers} />
  else if (view === 'transfer') content = <TransferView appUrl={props.appUrl} defaultList={lists[0]?.name ?? 'Tasks'} 
      onExportJson={() => downloadText(document, 'planner-backup-' + today + '.json', exportJson(data), 'application/json')}
      onExportCsv={() => downloadText(document, 'planner-tasks-' + today + '.csv', exportCsv(data), 'text/csv')} 
      onRestore={(text: string) => { actions.restore(text) }} onImport={actions.importRows} />
  else if (view === 'summary') content = <SummaryView data={data} today={today} />
  else if (view === 'settings') content = <SettingsView storeLabel={store.label} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser}
      onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} extras={data.settings.extras} onExtras={(on: boolean) => { actions.extras(on) }}
      hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey}>
      <AreasEditor data={data} onAddArea={actions.addArea} onDeleteArea={(id: string) => { actions.deleteArea(id) }} onListArea={(l: string, a: string | null) => { actions.listArea(l, a) }} />
    </SettingsView>
  else if (view === 'guide') content = <GuideView />
  else if (view === 'how-it-works') content = <HowItWorksView />
  else if (view === 'for-ai') content = <ForAiView appUrl={props.appUrl} />
  else content = taskView('My Day', 'Tasks you picked for today.', myDayTasks(data, today), true,
    'Nothing here yet. Add a task, or open a task and choose Add to My Day.', (t) => actions.addTask('my-day', null, t))

  return (
    <div className="planner">
      <Sidebar data={data} today={today} current={current} onAddList={actions.addList} />
      <main id="main" className="planner-main">
        {api.message !== '' && <p role="alert" className="message">{api.message} <button type="button" onClick={api.clearMessage}>Dismiss</button></p>}
        {api.saveState === 'failed' && <p role="alert" className="message">Your last change could not be saved. Check where your tasks are saved in Settings.</p>}
        {note !== '' && <p role="status">{note}</p>}
        {api.loaded ? content : <p role="status">Loading your tasks…</p>}
      </main>
      {task !== null && (
        <DetailPanel key={task.id} task={task} lists={lists} plans={data.plans} extras={data.settings.extras} today={today}
          onSave={(c) => actions.save(task.id, c)} onMyDay={() => { actions.myDay(task.id) }}
          onDelete={() => { if (actions.remove(task.id)) close() }} onClose={close} onReminderFile={() => {
            const ics = reminderIcs(task, new Date())
            if (ics) downloadText(document, 'planner-reminder.ics', ics, 'text/calendar')
          }}>
          <StepsEditor task={task} onAdd={(t: string) => actions.addStep(task.id, t)} onToggle={(s: string) => { actions.toggleStep(task.id, s) }}
            onDelete={(s: string) => { actions.deleteStep(task.id, s) }} onSuggest={props.geminiKey === '' ? null : () => suggest(task)} suggesting={suggesting} />
        </DetailPanel>
      )}
    </div>
  )
}
