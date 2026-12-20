# planner PlannerApp.tsx

**File:** `src/planner/PlannerApp.tsx`
**Tests:** `tests/planner-PlannerApp.test.tsx`
**Depends on:** `src/shared/storage.ts`, `src/shared/router.ts`, `src/shared/driveStore.ts`, `src/shared/gemini.ts`, `src/shared/download.ts`, `src/shared/ids.ts`, `src/shared/records.ts`, `src/planner/types.ts`, `src/planner/usePlanner.ts`, `src/planner/actions.ts`, `src/planner/views.ts`, `src/planner/transfer.ts`, `src/planner/ics.ts`, `src/planner/suggest.ts`, `src/planner/Sidebar.tsx`, `src/planner/ListResizer.tsx`, `src/planner/TopBar.tsx`, `src/planner/TaskView.tsx`, `src/planner/ListTools.tsx`, `src/planner/DetailPanel.tsx`, `src/planner/StepsEditor.tsx`, `src/planner/FocusView.tsx`, `src/planner/TransferView.tsx`, `src/planner/SettingsView.tsx`, `src/planner/ClaudeCopy.tsx`, `src/planner/AreasEditor.tsx`, `src/planner/SummaryView.tsx`, `src/shared/drawer.ts`, `src/planner/layouts.ts`, `src/planner/LayoutsEditor.tsx`, `src/planner/BulkView.tsx`, `src/planner/taskSort.ts`, `src/planner/SelectTasks.tsx`, `src/planner/MyDayPicker.tsx`, `src/planner/PlannedTools.tsx`

## Purpose
The Planner app: the top bar, the menu, the page named in the web address, messages, and the task details panel,
laid out as in `spec/design/DESIGN.md` (Layout: Planner). It also keeps whether the phone menu is open.
It joins the other Planner files together; it holds no rules of its own.

It also imports `GuideView.tsx`, `HowItWorksView.tsx`, `ForAiView.tsx` and `bulk.ts`, which are already written. They are left out of
**Depends on** because the whole prompt must fit the model's 65,536 tokens; keep their imports and calls exactly as they are in the file.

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
  onGeminiKey: (key: string) => void
  go: (hash: string) => void
  fetchFn: FetchLike
}

export function PlannerApp(props: PlannerAppProps): JSX.Element
```

## Rules
- **layout**: a `<div>` whose className is `planner`, plus ` menu-open` while the menu is open. It holds the `TopBar`, then `<div className="planner-body">` holding the `Sidebar`, then `<ListResizer width={listWidth} onChange={setListWidth} />` (from `ListResizer.tsx`, with `const [listWidth, setListWidth] = useListWidth()`; #340 (Planner: a resizable list panel, so full list names show)), then (only while the menu is open) `<div className="backdrop" aria-hidden="true">`, then `<main id="main" className="planner-main" tabIndex={-1} inert={drawer.open}>`, then the details panel when a task is open.
- **pop-up-details**: the Task details are a pop-up with no width handle and no Expand button ("Collapse and shrink tasks doesn't work well. Mayne just pop up a task form that isn't docked"). Make exactly these edits to today's file, and change nothing else for this rule:
  delete the line `import { PanelResizer, useStoredWidth } from './PanelResizer.tsx'`;
  delete the line `const [detailWidth, setDetailWidth] = useStoredWidth('planner-detail-width', { min: 288, max: 720, dflt: 352 })`;
  delete the two lines `const [expanded, setExpanded] = useState(false)` and `const DETAIL_LIMITS = { min: 288, max: 720, dflt: 352 }`;
  in the outer div's style, delete `, '--detail-width': detailWidth + 'px'` so it reads `style={{ '--list-width': listWidth + 'px' } as CSSProperties}`;
  delete the line `<PanelResizer className="detail-resizer" … onChange={setDetailWidth} />` before `<DetailPanel`;
  in the `DetailPanel` call, delete ` expanded={expanded} onExpand={() => { setExpanded(!expanded) }}`, so `onReminderFile`'s closing `}}` is followed straight by `>`.
- **list-width**: the outer `planner` div has `style={{ '--list-width': listWidth + 'px' } as CSSProperties}`, so the stylesheet can size the list panel from it.
- **menu**: the menu's state is `const drawer = useDrawer(route, 'planner-menu')` from `../shared/drawer.ts`, which starts closed, closes on every page change and handles Escape. The top bar's button calls `drawer.toggle`, a menu link (`onPick`) calls `drawer.close`, a search calls `drawer.close()`, and the backdrop calls `drawer.dismiss`. While it is open, `main` has `inert={drawer.open}` and so has the task's `DetailPanel` (`inert={drawer.open}`), so Tab never reaches the page behind the menu. `main` also has `tabIndex={-1}`, so dismissing a notice can hand it the keyboard. No `menuOpen` state or Escape handler of its own.
- **search**: the top bar's `query` is `route.params.q` (or `''`). The bar has no `key`, so it is not rebuilt by a search and the search box keeps the keyboard focus. Searching goes to `routeHash({ app: 'planner', view: 'search', params: { q: text.trim() } })`. The `search` page is a `TaskView` titled `Search`, with subtitle `Tasks matching "milk".` (the trimmed query in the quotes; `''` when the query is blank), the tasks `searchTasks(data, query)`, list names shown, empty text `No tasks match your search.` (or `Type in the search box to find a task.` when the query is blank), and no add box.
- **add-repeat**: each add box passes its title and repeat to `actions.addTask`, so a task added with Repeat set to Weekly repeats weekly.
- **loading**: until `api.loaded` is true, `main` shows only `<p role="status">` reading `Loading your tasks…`.
- **pages**: the page is `route.view`, or `my-day` when it is empty or unknown. `my-day`, `important`, `planned` and `list` use `TaskView`; the others use the view of that name. Titles, subtitles and empty texts are exactly as in the Shape.
- **keep-everything**: change only what these rules change; every page in the Shape stays, including the `list` page's `ListTools`. `actions.save` takes the `TaskChanges` the details panel gives.
- **list-drag**: the `Sidebar` gets `onOrderLists`, calling `actions.orderLists(ids)`, so lists can be dragged into order in the menu (#339 (Planner: drag lists into order)).
- **drop-task**: the `Sidebar` gets `onDropTask`, calling `actions.save(taskId, { listId })`, so a task dragged onto a list in the menu moves there (#338 (Planner: drag a task onto another list to move it)).
- **important-order**: the Important page passes only `onOrder`, calling `actions.orderImportant(ids)`, so starred tasks can be dragged into their own order (#343 (Planner: drag starred tasks into their own order in Important)).
- **list-move**: only a `list` page passes `onMove` to its `TaskView`, calling `actions.move(id, direction)`, so a list's tasks can be put in order (#327 (Planner: reorder tasks by hand and keep the order)), and `onOrder`, calling `actions.order(list.id, ids)`, so they can be dragged into order too (#341 (Planner: drag tasks into order, keeping the arrows)).
- **move-buttons-setting**: the move buttons are off until ticked in Settings ("Remove order arrows from steps as they are now sortable"). Make exactly three edits to today's file, and change nothing else for this rule:
  in the `TaskView` call of the shared page helper, add `moveButtons={data.settings.moveButtons === true}` after `onOrder={onOrder}`;
  in the `SettingsView` call, add `moveButtons={data.settings.moveButtons === true} onMoveButtons={(on) => { actions.moveButtons(on) }}` after the `onExtras` prop;
  in the `StepsEditor` call, replace `onMove={(s, d) => { actions.moveStep(task.id, s, d) }}` with `onMove={data.settings.moveButtons === true ? (s, d) => { actions.moveStep(task.id, s, d) } : undefined}`.
- **archive-areas**: the `AreasEditor` call gets `onArchiveArea={(id, on) => { actions.areaArchived(id, on) }}` after `onListArea`; make exactly that one edit to it ("Allow lists to be grouped for example I may want to have a group called archive where I put this in so they're off the screen but I can restore them into an active group").
- **list-options**: a `list` page passes `<ListTools key={list.id} list={list} onRename={…} onDelete={…} />` as the `tools` of its `TaskView`, exactly as in the Shape, so `List options` shows under the list's name. Renaming calls `actions.renameList`; deleting calls `actions.deleteList` and, when that returns true, goes to My Day.
- **claude-in-settings**: the `settings` page passes `claude={<ClaudeCopy store={store} data={data} />}` to `SettingsView`, exactly as in the Shape; `ClaudeCopy` hides itself when tasks are kept in this browser (#361 (Planner: merge Claude's own copy of the file, in a folder or in Drive)).
- **layouts**: a list page's `ListTools` gets `layouts={layouts(data)}` and `onLayout` calling `actions.setListLayout(list.id, id)`; `SettingsView` gets `layouts={<LayoutsEditor … />}` wired to `actions.addLayout`, `actions.editLayout` and `actions.deleteLayout`; `DetailPanel` gets `layouts={layouts(data)}` and `layoutId={listLayout(data, task.listId)?.id ?? null}`, so a task opens with its list's layout. All exactly as in the Shape (Planner: named task screen layouts you can switch).
- **bulk**: the `bulk` page is `BulkView`, wired exactly as in the Shape: `ask` sends the prompt with `askGemini(props.fetchFn, props.geminiKey, prompt)`, `onApply` is `actions.bulk(items, setBulkUndo)`, and `onUndo` undoes the kept `bulkUndo` with `actions.undoBulk` and then forgets it, so one Undo reverses the last bulk change and no more (Planner: bulk changes by asking Gemini, approved before they run).
- **areas-sprint-edits** ("Areas Should be editable names", "Areas for grouping lists should be sortable", "Planner: move a list to another area from its List options"): make exactly three edits to today's file, as in the Shape, and change nothing else. Add the line `import { liveAreas } from './focus.ts'` straight after the import from `./views.ts`. On the list page's `ListTools`, after `onLayout={(id) => { actions.setListLayout(list.id, id) }}` add `areas={data.settings.extras ? liveAreas(data) : undefined} onArea={(a) => { actions.listArea(list.id, a) }}`. On the `AreasEditor`, after `onArchiveArea={(id, on) => { actions.areaArchived(id, on) }}` add `onRenameArea={actions.renameArea} onOrderAreas={(ids) => { actions.orderAreas(ids) }} moveButtons={data.settings.moveButtons === true}`.
- **plan-dates** ("Allow focus plan dates to be edited"): the `FocusView` call gets `onPlanDates={actions.planDates}` after its `onFinish`; make exactly that one edit to it.
- **areas-in-settings**: the `settings` page passes `<AreasEditor data={data} onAddArea={actions.addArea} onDeleteArea={…} onListArea={…} />` as the children of `SettingsView`, exactly as in the Shape, so with the extras on, Settings shows `Areas`.
- **missing-list**: a `list` page whose id is not a live list shows `<h1 id="view-title">` reading `List not found` and a `<p>` reading `This list no longer exists.`
- **messages**: when `api.message` is not empty, `main` starts with `<p role="alert" className="message">` showing it and a `type="button"` button `Dismiss` that calls `api.clearMessage()`. When `api.saveState` is `'failed'`, a `<p role="alert" className="message">` reading `Your last change could not be saved. Check where your tasks are saved in Settings.` A `note` (from Gemini) shows in `<p role="status" className="message">` with the note and a `type="button"` button `Dismiss` that clears it.
- **messages-in-panel**: while a task is open, the three message paragraphs of **messages** (the message with Dismiss, the save failure, the note with Dismiss) are not in `main`; they are the first children of the `DetailPanel`, before `StepsEditor`, so a Gemini error shows beside the steps and is not hidden behind the panel on a phone. Build them once as `const messages = (<>…</>)`, then write `{task === null && messages}` in `main` and `{messages}` inside the `DetailPanel`.
- **page-change**: an effect on `view` and `route.id` calls `api.clearMessage()`, so a message never follows you to another page. It never calls a state setter (the lint rule against setting state in an effect).
- **first-visit**: My Day's subtitle is `Tasks due today.` and its empty text is `Nothing due today. Add a task here, or give a task today's due date. New here? The Guide in the menu shows how Planner works.` (Planner: My Day shows every task due today, as a filter)
- **important-subtitle**: the Important page's subtitle is `Tasks you starred, from every list.`
- **open-task**: opening a task calls `go(routeHash({ app: 'planner', view, id: route.id, params: { task: taskId } }))`; on the `search` page the params also keep `q`: `{ q: query, task: taskId }`. The open task is the live task whose id is `route.params.task`; closing calls `go` with the same route and no params (on the `search` page, `{ q: query }`).
- **downloads**: `Download backup` saves `exportJson(data)` as `'planner-backup-' + today + '.json'` (`application/json`); `Download spreadsheet (CSV)` saves `exportCsv(data)` as `'planner-tasks-' + today + '.csv'` (`text/csv`); `Download reminder` saves `reminderIcs(task, new Date())` as `'planner-reminder.ics'` (`text/calendar`). All use `downloadText(document, …)`.
- **suggest**: when `geminiKey` is not empty, `StepsEditor` gets `onSuggest`, which, given `wholeList`, asks `askGemini(fetchFn, geminiKey, stepsPrompt(task, data, wholeList))`, then adds `parseSteps(answer)` with `actions.addSteps` and clears the `note`; on failure the error's message becomes the `note` (example: a key Google refuses shows `Gemini did not accept your key. Check it in Settings.`). Use `askGemini` from `gemini.ts`; never call `fetchFn` directly here, since `askGemini` already trims the key and checks the reply. When the key is empty, `onSuggest` is null.
- **find-and-sort-edits** ("Planner: sort a list by due date, importance, title or date added"): The list page sorts and can open the select page, the Planned page filters and groups, and My Day can pick tasks. Make exactly these 11 edits to the current file and change nothing else in it. The edits that other rules name are already in the file.
  Replace exactly
  ```tsx
import { liveAreas } from './focus.ts'
  ```
  with exactly
  ```tsx
import { liveAreas } from './focus.ts'
import { groupTasks, showPlanned, sortTasks, type TaskGroup } from './taskSort.ts'
  ```
  Then replace exactly
  ```tsx
import { ListTools } from './ListTools.tsx'
  ```
  with exactly
  ```tsx
import { ListTools } from './ListTools.tsx'
import { SelectTasks } from './SelectTasks.tsx'
import { MyDayPicker } from './MyDayPicker.tsx'
import { PlannedTools, usePlannedChoice } from './PlannedTools.tsx'
  ```
  Then replace exactly
  ```tsx
  const [listWidth, setListWidth] = useListWidth()
  ```
  with exactly
  ```tsx
  const [listWidth, setListWidth] = useListWidth()
  const [planned, setPlanned] = usePlannedChoice()
  ```
  Then replace exactly
  ```tsx
onOrder?: (ids: string[]) => void) => (
  ```
  with exactly
  ```tsx
onOrder?: (ids: string[]) => void, groups?: TaskGroup[]) => (
  ```
  Then replace exactly
  ```tsx
moveButtons={data.settings.moveButtons === true} {...rowHandlers} />
  )
  ```
  with exactly
  ```tsx
moveButtons={data.settings.moveButtons === true}
      plans={data.settings.extras ? data.plans : undefined} groups={groups} {...rowHandlers} />
  )
  const extras = data.settings.extras
  const plannedShown = showPlanned(plannedTasks(data), planned.show, today)
  const plannedGroups = planned.by === 'none' || (planned.by === 'plan' && !extras) ? undefined : groupTasks(plannedShown, planned.by, lists, data.plans)
  ```
  Then replace exactly
  ```tsx
'Tasks with a due date, soonest first.', plannedTasks(data), true, 'Tasks with a due date appear here.', (t, r) => actions.addTask('planned', null, t, r))
  ```
  with exactly
  ```tsx
'Tasks with a due date, soonest first.', plannedShown, true, planned.show === 'all' ? 'Tasks with a due date appear here.' : 'No tasks here. Choose All planned to see the rest.', (t, r) => actions.addTask('planned', null, t, r),
    <PlannedTools choice={planned} onChoice={setPlanned} today={today} extras={extras} />, undefined, undefined, plannedGroups)
  ```
  Then replace exactly
  ```tsx
    : taskView(list.name, '', listTasks(data, list.id), false,
  ```
  with exactly
  ```tsx
    : route.params.select === '1' ? <SelectTasks key={list.id} list={list} tasks={sortTasks(listTasks(data, list.id), list.sort).filter((t) => !t.done)} lists={lists}
        onComplete={actions.completeTasks} onMove={actions.moveTasks} onDelete={actions.deleteTasks}
        onDone={() => go(routeHash({ app: 'planner', view: 'list', id: list.id }))} />
    : taskView(list.name, '', sortTasks(listTasks(data, list.id), list.sort), false,
  ```
  Then replace exactly
  ```tsx
onArea={(a) => { actions.listArea(list.id, a) }} />,
  ```
  with exactly
  ```tsx
onArea={(a) => { actions.listArea(list.id, a) }}
          onSort={(s) => { actions.listSort(list.id, s) }} onSelect={() => go(routeHash({ app: 'planner', view: 'list', id: list.id, params: { select: '1' } }))} />,
  ```
  Then replace exactly
  ```tsx
        (id, d) => { actions.move(id, d) }, (ids) => { actions.order(list.id, ids) })
  ```
  with exactly
  ```tsx
        list.sort ? undefined : (id, d) => { actions.move(id, d) }, list.sort ? undefined : (ids) => { actions.order(list.id, ids) })
  ```
  Then replace exactly
  ```tsx
(t, r) => actions.addTask('my-day', null, t, r))
  ```
  with exactly
  ```tsx
(t, r) => actions.addTask('my-day', null, t, r),
    <MyDayPicker data={data} today={today} onAdd={(id) => actions.save(id, { due: today })} />)
  ```
  Then replace exactly
  ```tsx
if (actions.remove(task.id)) close() }} onClose={close} onReminderFile={() => {
              const ics = reminderIcs(task, new Date())
  ```
  with exactly
  ```tsx
if (actions.remove(task.id)) close() }} onClose={() => { clearMessage(); close() }} onReminderFile={(c) => {
              const ics = reminderIcs({ ...task, title: (c.title ?? task.title).trim(), notes: c.notes ?? task.notes, due: c.due ?? null, remind: c.remind ?? null,
                repeat: c.repeat ?? task.repeat, repeatRule: c.repeatRule }, new Date())
  ```

## Shape
The file starts with exactly these imports; keep every one of them, including the three `import type` lines for the props:
```tsx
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
import type { BulkUndo } from './bulk.ts'
import { layouts, listLayout } from './layouts.ts'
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
```
Drop an import only if the finished file never uses it (lint fails on unused imports).
```tsx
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
        <ListTools key={list.id} list={list} onRename={(n) => actions.renameList(list.id, n)}
          onDelete={() => { if (actions.deleteList(list.id)) go(routeHash({ app: 'planner', view: 'my-day' })) }}
          layouts={layouts(data)} onLayout={(id) => { actions.setListLayout(list.id, id) }}
          areas={data.settings.extras ? liveAreas(data) : undefined} onArea={(a) => { actions.listArea(list.id, a) }}
          onSort={(s) => { actions.listSort(list.id, s) }} onSelect={() => go(routeHash({ app: 'planner', view: 'list', id: list.id, params: { select: '1' } }))} />,
        list.sort ? undefined : (id, d) => { actions.move(id, d) }, list.sort ? undefined : (ids) => { actions.order(list.id, ids) })
  else if (view === 'focus') content = <FocusView data={data} today={today} onAddPlan={actions.addPlan} onFinish={(id) => { actions.finishPlan(id) }} onPlanDates={actions.planDates} {...rowHandlers} />
  else if (view === 'transfer') content = <TransferView appUrl={props.appUrl} defaultList={lists[0]?.name ?? 'Tasks'} onExportJson={...} onExportCsv={...} onRestore={actions.restore} onImport={actions.importRows} />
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
      {task !== null && (<>
        <DetailPanel key={task.id} task={task} lists={lists} plans={data.plans} extras={data.settings.extras} inert={drawer.open}
          layouts={layouts(data)} layoutId={listLayout(data, task.listId)?.id ?? null}
          onSave={(c) => actions.save(task.id, c)}
          onDelete={() => { if (actions.remove(task.id)) close() }} onClose={close} onReminderFile={() => {
            const ics = reminderIcs(task, new Date())
            if (ics) downloadText(document, 'planner-reminder.ics', ics, 'text/calendar')
          }}>
          {messages}
          <StepsEditor task={task} onAdd={(t) => actions.addStep(task.id, t)} onToggle={(s) => { actions.toggleStep(task.id, s) }}
            onDelete={(s) => { actions.deleteStep(task.id, s) }} onMove={data.settings.moveButtons === true ? (s, d) => { actions.moveStep(task.id, s, d) } : undefined}
            onOrder={(ids) => { actions.orderSteps(task.id, ids) }} onSuggest={props.geminiKey === '' ? null : (wholeList) => suggest(task, wholeList)} suggesting={suggesting} />
        </DetailPanel>
      </>)}
      </div>
    </div>
  )
}
```
`askGemini` comes from `../shared/gemini.ts` (`import { askGemini } from '../shared/gemini.ts'`); `Repeat` comes from `./types.ts`; `searchTasks` from `./views.ts`.
When loading is not finished, the main area shows only the loading line (messages above it may still show).

## Out of scope
Choosing the storage (the parent does that), other apps.
