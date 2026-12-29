# planner PlannerApp.tsx

**File:** `src/planner/PlannerApp.tsx`
**Tests:** `tests/planner-PlannerApp.test.tsx`, `tests/planner-PlannerApp-copyMerge.test.tsx`, `tests/planner-PlannerApp-sprintReview.test.tsx`, `tests/planner-PlannerApp-hideDone.test.tsx`, `tests/planner-PlannerApp-search.test.tsx`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/actions.ts`, `src/planner/planActions.ts`, `src/shared/router.ts`, `src/planner/transfer.ts`, `src/shared/download.ts`, `src/shared/ids.ts`, `src/planner/views.ts`, `src/shared/gemini.ts`, `src/planner/TopBar.tsx`, `src/planner/Sidebar.tsx`, `src/planner/ListResizer.tsx`, `src/planner/TaskView.tsx`, `src/planner/ListPage.tsx`, `src/planner/MyDayPicker.tsx`, `src/planner/PlannedPage.tsx`, `src/planner/TaskPanel.tsx`, `src/planner/FocusView.tsx`, `src/planner/TransferView.tsx`, `src/planner/SettingsPage.tsx`, `src/planner/BulkView.tsx`, `src/planner/SummaryView.tsx`, `src/planner/GuideView.tsx`, `src/planner/HowItWorksView.tsx`, `src/planner/ForAiView.tsx`, `src/planner/types.ts`, `src/shared/storage.ts`, `src/shared/drawer.ts`, `src/shared/driveStore.ts`, `src/planner/bulk.ts`, `src/shared/records.ts`, `src/planner/AdvancedSearchView.tsx`, `src/shared/storedFlag.ts`, `src/planner/WaitingPage.tsx`, `src/planner/ReviewPage.tsx`, `src/planner/AgentsPage.tsx`, `src/planner/codingSetting.ts`, `src/planner/SprintReviewView.tsx`, `src/planner/hideDone.ts`, `src/planner/HideDoneSwitch.tsx`, `src/planner/searchStart.ts`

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
- **menu**: the menu's state is `useDrawer(route, 'planner-menu')`. The top bar toggles it, a menu link, a search or the Advanced button closes it, the backdrop dismisses it, and `main` and the pop-up are `inert` while it is open.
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
- **open-task**: the open task is the live task whose id is `route.params.task`. Opening a task goes to the same view and id with `{ ...keptParams(view, route.params), task: id }`, and closing it with `keptParams(view, route.params)`, so Search keeps its query and Advanced search its words and lists.
- **downloads**: `Download backup` saves `planner-backup-<today>.json` and `Download spreadsheet (CSV)` saves `planner-tasks-<today>.csv`.
- **bulk**: `onApply` is `actions.bulk(items, setBulkUndo)`. Undo uses the kept `bulkUndo`, then forgets it, so one Undo reverses the last bulk change only.
- **sprint-mode** ("Have a sprint planning mode"): `Sidebar` gets `onLeavePlan={(taskId) => { actions.save(taskId, { focusId: null }) }}`, and every `taskView` passes `dragTasks={data.settings.extras}`, so My Day, Important and search results can be dragged onto a plan.
- **grid-edit** ("Grid view should allow in place editing of data"): AdvancedSearchView gets `onSave={actions.save}`.
- **hide-menu** ("Grid view fills the page from the left, and the left panel can collapse"): `PANEL_HIDDEN_KEY` is `planner-panel-hidden`; `useStoredFlag(PANEL_HIDDEN_KEY)` holds whether the menu is hidden. While hidden the outer div has class `panel-hidden` and main starts with a secondary button "Show menu", class `panel-show`, `aria-controls="planner-menu"` and `aria-expanded="false"`. Sidebar gets `onHide`. After either button the other one takes the focus.
- **waiting** ("Show what Claude is waiting for me to review and approve"): the view `waiting` is known, and shows `WaitingPage` with `onOpen`, `onApprove={actions.approve}` and `onAskForChanges={actions.askForChanges}`.
- **settings-section** ("Planner: show a notice outside Settings when Claude has proposed a change"): the Settings page gets `section={route.id}`, so `#/planner/settings/proposals` opens it at the proposed changes.

- **decide** ("Planner: build reviews open as a short, structured page"): only the review page gets `onDecide={actions.decide}`; Waiting for you links to it.
- **review** ("Planner: a review page with a comment on each line"): `review` is a known view; it shows `<ReviewPage>` (from `./ReviewPage.tsx`, keyed by `route.id` and `route.params.doc`, so each document opens with no comments) for task `route.id` and document type `route.params.doc`, with `onDecide={actions.decide}`, going to the Waiting for Ben page once an answer is recorded.
- **agents-page** ("Planner: an Agents page with who does each role, and a Claude running low switch"): `agents` is a known view, showing `<AgentsPage data={data} actions={actions} />`.
- **start-work** ("Planner: start work on a task or a Focus plan from Planner"): the Focus view gets `onStartWork={actions.startWork}`.
- **coding** ("Planner: a setting that turns on coding with AI"): FocusView gets `onStartWork` only while `codingOn(data)` (from `./codingSetting.ts`), so a Focus plan's Start work shows only with Coding with AI on.
- **sprint-review** ("Planner: a sprint review page for a Focus plan"): `sprint-review` is a known view; it shows `<SprintReviewView data={data} planId={route.id ?? ''} onReleaseNote={(taskId, note) => actions.save(taskId, { releaseNote: note })} />` (from `./SprintReviewView.tsx`), so `#/planner/sprint-review/<plan id>` opens that plan's review and its release notes save through the same checks as any task change.

- **search-hide-done** ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"): `useHideDone(SEARCH_PLACE)` is called with the other hooks at the top of `PlannerApp`, before any return. The Search page's `tools` are its Advanced search paragraph, then `<HideDoneSwitch hide={…} onHide={…} />`. Its tasks are `withoutDone(searchTasks(data, query), hide)`, so while hiding there is no Completed section and no done task shows. Its empty text is checked in this order: a blank query gives `Type in the search box to find a task.`; otherwise, while hiding and `searchTasks` found a task, `No tasks still to do match your search. Completed tasks are hidden.`; otherwise `No tasks match your search.` The Advanced search page has no switch: its Done choice already picks open tasks, done ones or both.
- **sprint-pick**: `#/planner/sprint-pick/<plan id>` shows the Plan a sprint page ("Sprint planning mode for iphone").
- **main-release**: Waiting for you gets `onApproveMainRelease={actions.approveMainRelease}`.
- **notice** ("Planner: notify me when something new is waiting for me, while Planner is open"): calls `useWaitingNotice(data, api.loaded)`.

These rules are for "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box":
- **top-advanced**: `TopBar` gets `onAdvanced`, which closes the menu and goes to `routeHash({ app: 'planner', view: 'advanced-search', params: startParams({ words: text, listIds: [] }) })`. Example: ` milk ` goes to `#/planner/advanced-search?q=milk`; an empty box goes to `#/planner/advanced-search`.
- **search-link**: the Search page's Advanced search link is `routeHash({ app: 'planner', view: 'advanced-search', params: startParams({ words: query, listIds: [] }) })`, so it opens with the words already searched. Example: on `#/planner/search?q=milk` it is `#/planner/advanced-search?q=milk`.
- **advanced-start**: the Advanced search page gets `start={startGroups(readStart(route.params, data), newId)}` and `key={'start:' + (route.params.q ?? '') + '|' + (route.params.lists ?? '')}`, so `#/planner/advanced-search?q=milk&lists=shop` opens with "Title or notes" containing `milk` and List set to Shopping, and a new address starts a new page. Opening or closing a task keeps `q` and `lists` (see open-task), so the key stays and the conditions being changed are kept. The top bar's box shows `q` there too, as on Search.

## Shape
```tsx
const [searchHidesDone, setSearchHidesDone] = useHideDone(SEARCH_PLACE)
// ...
const open = (id: string) => go(routeHash({ app: 'planner', view, id: route.id, params: { ...keptParams(view, route.params), task: id } }))
const close = () => go(routeHash({ app: 'planner', view, id: route.id, params: keptParams(view, route.params) }))
const advanced = (text: string) => { drawer.close(); go(routeHash({ app: 'planner', view: 'advanced-search', params: startParams({ words: text, listIds: [] }) })) }
// ...
else if (view === 'search') {
  const found = searchTasks(data, query)
  const emptyText = query.trim() === '' ? 'Type in the search box to find a task.'
    : searchHidesDone && found.length > 0 ? 'No tasks still to do match your search. Completed tasks are hidden.' : 'No tasks match your search.'
  content = taskView('Search', query.trim() === '' ? '' : 'Tasks matching "' + query.trim() + '".', withoutDone(found, searchHidesDone), emptyText, null,
    <><p><a href={routeHash({ app: 'planner', view: 'advanced-search', params: startParams({ words: query, listIds: [] }) })}>Advanced search</a>: find tasks by any field, and save the search.</p>
      <HideDoneSwitch hide={searchHidesDone} onHide={setSearchHidesDone} /></>)
}
else if (view === 'advanced-search') content = <AdvancedSearchView key={'start:' + (route.params.q ?? '') + '|' + (route.params.lists ?? '')}
  start={startGroups(readStart(route.params, data), newId)} data={data} actions={actions} newId={newId} onOpen={open} onSave={actions.save}
  select={/* ...as now... */} renderList={/* ...as now... */} />
// ...
<TopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} query={query} onSearch={search} onAdvanced={advanced} onRefresh={api.refresh} />
```

## Out of scope
What each page looks like, and any rule about tasks: those are in the other Planner files. Which conditions a start gives and what an address keeps: `searchStart.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { useWaitingNotice } from './waitingNotice.ts'

=======
import { useWaitingNotice } from './waitingNotice.ts'
import { keptParams, readStart, startGroups, startParams } from './searchStart.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  const open = (id: string) => go(routeHash({ app: 'planner', view, id: route.id, params: view === 'search' ? { q: query, task: id } : { task: id } }))
  const close = () => go(routeHash({ app: 'planner', view, id: route.id, params: view === 'search' ? { q: query } : {} }))
=======
  const open = (id: string) => go(routeHash({ app: 'planner', view, id: route.id, params: { ...keptParams(view, route.params), task: id } }))
  const close = () => go(routeHash({ app: 'planner', view, id: route.id, params: keptParams(view, route.params) }))
  const advanced = (text: string) => { drawer.close(); go(routeHash({ app: 'planner', view: 'advanced-search', params: startParams({ words: text, listIds: [] }) })) }
>>>>>>> REPLACE
<<<<<<< SEARCH
      <><p><a href={routeHash({ app: 'planner', view: 'advanced-search' })}>Advanced search</a>: find tasks by any field, and save the search.</p>
=======
      <><p><a href={routeHash({ app: 'planner', view: 'advanced-search', params: startParams({ words: query, listIds: [] }) })}>Advanced search</a>: find tasks by any field, and save the search.</p>
>>>>>>> REPLACE
<<<<<<< SEARCH
  else if (view === 'advanced-search') content = <AdvancedSearchView data={data} actions={actions} newId={newId} onOpen={open} onSave={actions.save}
=======
  else if (view === 'advanced-search') content = <AdvancedSearchView key={'start:' + (route.params.q ?? '') + '|' + (route.params.lists ?? '')}
    start={startGroups(readStart(route.params, data), newId)} data={data} actions={actions} newId={newId} onOpen={open} onSave={actions.save}
>>>>>>> REPLACE
<<<<<<< SEARCH
      <TopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} query={query} onSearch={search} onRefresh={api.refresh} />
=======
      <TopBar menuOpen={drawer.open} onMenu={drawer.toggle} saveState={api.saveState} query={query} onSearch={search} onAdvanced={advanced} onRefresh={api.refresh} />
>>>>>>> REPLACE
```
